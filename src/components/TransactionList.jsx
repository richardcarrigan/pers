import { useMutation, useQuery } from '@apollo/client/react';
import { extractClosestEdge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { announce } from '@atlaskit/pragmatic-drag-and-drop-live-region';
import { monitorForElements } from '@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter';
import { reorder } from '@atlaskit/pragmatic-drag-and-drop/utils/reorder';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert,
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';

import Transaction from '../components/Transaction';
import { UPDATE_ACCOUNT, UPDATE_USER_SETTINGS } from '../graphQL/mutations';
import { GET_USER_SETTINGS } from '../graphQL/queries';

const OLDEST_TO_NEWEST = 'OLDEST_TO_NEWEST';
const NEWEST_TO_OLDEST = 'NEWEST_TO_OLDEST';
const transactionDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  year: 'numeric',
  day: 'numeric',
});

const TransactionList = ({ account, setTransactionFormData, userId }) => {
  const { _id: accountId, name, balance, transactions } = account;

  const [updateAccount] = useMutation(UPDATE_ACCOUNT);
  const [updateUserSettings, { loading: updatingSortOrder }] =
    useMutation(UPDATE_USER_SETTINGS);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOrderError, setSortOrderError] = useState('');
  const {
    data: settingsData,
    error: settingsError,
    loading: loadingSettings,
  } = useQuery(GET_USER_SETTINGS, { variables: { userId } });
  const sortOrder =
    settingsData?.userSettings?.transactionSortOrder ?? OLDEST_TO_NEWEST;

  const indexedTransactions = useMemo(
    () =>
      transactions.map((transaction, originalIndex) => ({
        transaction,
        originalIndex,
      })),
    [transactions],
  );
  const sortedTransactions = useMemo(
    () =>
      [...indexedTransactions].sort((first, second) => {
        const dateDifference =
          Number(first.transaction.startDate) -
          Number(second.transaction.startDate);

        if (dateDifference !== 0) {
          return sortOrder === OLDEST_TO_NEWEST
            ? dateDifference
            : -dateDifference;
        }

        return first.originalIndex - second.originalIndex;
      }),
    [indexedTransactions, sortOrder],
  );
  const transactionGroups = useMemo(() => {
    const groups = [];

    sortedTransactions.forEach((entry, displayIndex) => {
      const date = transactionDateFormatter.format(
        new Date(Number(entry.transaction.startDate)),
      );
      const lastGroup = groups[groups.length - 1];
      const indexedEntry = { ...entry, displayIndex };

      if (lastGroup?.date === date) {
        lastGroup.transactions.push(indexedEntry);
      } else {
        groups.push({ date, transactions: [indexedEntry] });
      }
    });

    return groups;
  }, [sortedTransactions]);
  const filteredTransactionGroups = useMemo(
    () =>
      transactionGroups
        .map(({ date, transactions: groupTransactions }) => ({
          date,
          transactions: groupTransactions.filter(({ transaction }) =>
            transaction.description
              .toLowerCase()
              .includes(searchTerm.trim().toLowerCase()),
          ),
        }))
        .filter(
          ({ transactions: groupTransactions }) => groupTransactions.length,
        ),
    [searchTerm, transactionGroups],
  );
  const transactionBalances = useMemo(() => {
    const balances = new Map();
    let chronologicalBalance = balance;
    const chronologicalTransactions = [...indexedTransactions].sort(
      (first, second) => {
        const dateDifference =
          Number(first.transaction.startDate) -
          Number(second.transaction.startDate);
        return dateDifference || first.originalIndex - second.originalIndex;
      },
    );

    chronologicalTransactions.forEach(({ transaction, originalIndex }) => {
      if (transaction.type === 'income') {
        chronologicalBalance += transaction.amount;
      } else {
        chronologicalBalance -= transaction.amount;
      }
      balances.set(originalIndex, chronologicalBalance);
    });

    return balances;
  }, [balance, indexedTransactions]);

  const handleToggleSortOrder = async () => {
    const transactionSortOrder =
      sortOrder === OLDEST_TO_NEWEST ? NEWEST_TO_OLDEST : OLDEST_TO_NEWEST;
    setSortOrderError('');

    try {
      await updateUserSettings({
        variables: { userId, transactionSortOrder },
        optimisticResponse: {
          updateUserSettings: {
            __typename: 'UserSettings',
            userId,
            transactionSortOrder,
          },
        },
        update(cache, { data }) {
          if (!data?.updateUserSettings) {
            return;
          }

          cache.writeQuery({
            query: GET_USER_SETTINGS,
            variables: { userId },
            data: { userSettings: data.updateUserSettings },
          });
        },
      });
    } catch (error) {
      setSortOrderError(error.message);
    }
  };

  const handleToggleSearch = () => {
    setSearchOpen((isOpen) => !isOpen);

    if (searchOpen) {
      setSearchTerm('');
    }
  };

  const moveTransaction = useCallback(
    (startIndex, finishIndex, copyDateFromNeighbor = false) => {
      if (
        startIndex === finishIndex ||
        startIndex < 0 ||
        finishIndex < 0 ||
        startIndex >= sortedTransactions.length ||
        finishIndex >= sortedTransactions.length
      ) {
        return;
      }

      const updatedTransactions = reorder({
        list: sortedTransactions.map(({ transaction }) => transaction),
        startIndex,
        finishIndex,
      }).map((transaction) => {
        const { __typename, ...reducedTransaction } = transaction;
        return reducedTransaction;
      });

      if (copyDateFromNeighbor) {
        const neighborIndex =
          finishIndex === 0 ? finishIndex + 1 : finishIndex - 1;
        updatedTransactions[finishIndex] = {
          ...updatedTransactions[finishIndex],
          startDate: updatedTransactions[neighborIndex].startDate,
        };
      }

      updateAccount({
        variables: {
          accountId,
          name,
          balance,
          transactions: updatedTransactions,
        },
        optimisticResponse: {
          updateAccount: {
            _id: accountId,
            __typename: 'Account',
            name,
            balance,
            transactions: updatedTransactions,
          },
        },
      });

      announce(
        `Moved ${sortedTransactions[startIndex].transaction.description} to position ${
          finishIndex + 1
        } of ${sortedTransactions.length}.`,
      );
    },
    [accountId, balance, name, sortedTransactions, updateAccount],
  );

  useEffect(
    () =>
      monitorForElements({
        onDrop({ source, location }) {
          const target = location.current.dropTargets[0];

          if (
            source.data.type !== 'transaction' ||
            target?.data.type !== 'transaction'
          ) {
            return;
          }

          const sourceIndex = source.data.index;
          const targetIndex = target.data.index;
          const edge = extractClosestEdge(target.data);

          if (
            typeof sourceIndex !== 'number' ||
            typeof targetIndex !== 'number' ||
            !edge ||
            (edge !== 'top' && edge !== 'bottom') ||
            sourceIndex === targetIndex
          ) {
            return;
          }

          const insertIndex = targetIndex + (edge === 'bottom' ? 1 : 0);
          const finishIndex =
            insertIndex > sourceIndex ? insertIndex - 1 : insertIndex;

          if (sourceIndex === finishIndex) {
            return;
          }

          if (sourceIndex !== finishIndex) {
            moveTransaction(sourceIndex, finishIndex, true);
          }
        },
      }),
    [moveTransaction],
  );

  return (
    <>
      {(settingsError || sortOrderError) && (
        <Alert severity="error">
          {sortOrderError || settingsError.message}
        </Alert>
      )}
      <TableContainer
        component={Paper}
        sx={{ marginBlock: '15px', maxHeight: '70vh' }}
      >
        <Table stickyHeader>
          <TableHead
            sx={{
              '& .MuiTableCell-stickyHeader': {
                zIndex: 3,
              },
            }}
          >
            <TableRow>
              <TableCell sx={{ py: 0, height: 56 }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                  }}
                >
                  <Box sx={{ whiteSpace: 'nowrap' }}>
                    <span>Description</span>
                    {searchOpen && (
                      <TextField
                        autoFocus
                        id="transaction-search-field"
                        slotProps={{
                          htmlInput: { 'aria-label': 'Search transactions' },
                        }}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search"
                        size="small"
                        sx={{
                          width: 180,
                          maxWidth: '45%',
                          ml: 1,
                          verticalAlign: 'middle',
                        }}
                        value={searchTerm}
                      />
                    )}
                    <IconButton
                      aria-controls={
                        searchOpen ? 'transaction-search-field' : undefined
                      }
                      aria-expanded={searchOpen}
                      aria-label={
                        searchOpen
                          ? 'Close transaction search'
                          : 'Search transactions'
                      }
                      onClick={handleToggleSearch}
                      size="small"
                      sx={{ ml: 1, verticalAlign: 'middle' }}
                      title={
                        searchOpen
                          ? 'Close and clear search'
                          : 'Search transactions'
                      }
                    >
                      {searchOpen ? (
                        <CloseIcon fontSize="small" />
                      ) : (
                        <SearchIcon fontSize="small" />
                      )}
                    </IconButton>
                  </Box>
                  <IconButton
                    aria-label={`Sort ${
                      sortOrder === OLDEST_TO_NEWEST
                        ? 'newest to oldest'
                        : 'oldest to newest'
                    }`}
                    aria-pressed={sortOrder === OLDEST_TO_NEWEST}
                    disabled={loadingSettings || updatingSortOrder}
                    onClick={handleToggleSortOrder}
                    size="small"
                    title={`Currently ${
                      sortOrder === OLDEST_TO_NEWEST
                        ? 'oldest to newest'
                        : 'newest to oldest'
                    }; click to reverse`}
                  >
                    {sortOrder === OLDEST_TO_NEWEST ? (
                      <ArrowDownwardIcon fontSize="small" />
                    ) : (
                      <ArrowUpwardIcon fontSize="small" />
                    )}
                  </IconButton>
                </Box>
              </TableCell>
              <TableCell sx={{ textAlign: 'right' }}>Amount</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredTransactionGroups.map(
              ({ date, transactions: groupTransactions }) => (
                <Fragment key={date}>
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      sx={{
                        position: 'sticky',
                        top: 56,
                        zIndex: 2,
                        bgcolor: 'background.paper',
                        fontWeight: 'bold',
                      }}
                    >
                      {date}
                    </TableCell>
                  </TableRow>
                  {groupTransactions.map(
                    ({ transaction, originalIndex, displayIndex }) => (
                      <Transaction
                        balance={transactionBalances.get(originalIndex)}
                        index={displayIndex}
                        key={originalIndex}
                        onMoveTransaction={moveTransaction}
                        setTransactionFormData={setTransactionFormData}
                        transaction={transaction}
                        transactionIndex={originalIndex}
                        transactionCount={sortedTransactions.length}
                      />
                    ),
                  )}
                </Fragment>
              ),
            )}
            {filteredTransactionGroups.length === 0 && (
              <TableRow>
                <TableCell colSpan={3}>No transactions found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
};

export default TransactionList;
