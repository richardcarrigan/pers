import { useMutation } from '@apollo/client/react';
import { extractClosestEdge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { announce } from '@atlaskit/pragmatic-drag-and-drop-live-region';
import { monitorForElements } from '@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter';
import { reorder } from '@atlaskit/pragmatic-drag-and-drop/utils/reorder';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';

import Transaction from '../components/Transaction';
import { UPDATE_ACCOUNT } from '../graphQL/mutations';

const TransactionList = ({ account, setTransactionFormData }) => {
  const { _id: accountId, name, balance, transactions } = account;

  const [updateAccount] = useMutation(UPDATE_ACCOUNT);
  const [searchTerm, setSearchTerm] = useState('');

  const moveTransaction = useCallback(
    (startIndex, finishIndex, copyDateFromNeighbor = false) => {
      if (
        startIndex === finishIndex ||
        startIndex < 0 ||
        finishIndex < 0 ||
        startIndex >= transactions.length ||
        finishIndex >= transactions.length
      ) {
        return;
      }

      const updatedTransactions = reorder({
        list: transactions,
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
        `Moved ${transactions[startIndex].description} to position ${
          finishIndex + 1
        } of ${transactions.length}.`,
      );
    },
    [accountId, balance, name, transactions, updateAccount],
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

  let runningBalance = balance;

  return (
    <>
      <TextField
        fullWidth
        label="Search transactions"
        margin="normal"
        onChange={(event) => setSearchTerm(event.target.value)}
        value={searchTerm}
      />
      <TableContainer
        component={Paper}
        sx={{ marginBlock: '15px' }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell sx={{ textAlign: 'right' }}>Amount</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {transactions.map((transaction, index) => {
              // This fixes calculation issues when a transaction is either dropped in its starting location or outside the droppable area
              if (index === 0) {
                runningBalance = balance;
              }
              if (transaction.type === 'income') {
                runningBalance += transaction.amount;
              } else {
                runningBalance -= transaction.amount;
              }

              if (
                !transaction.description
                  .toLowerCase()
                  .includes(searchTerm.trim().toLowerCase())
              ) {
                return null;
              }

              return (
                <Transaction
                  balance={runningBalance}
                  index={index}
                  key={index}
                  onMoveTransaction={moveTransaction}
                  setTransactionFormData={setTransactionFormData}
                  transaction={transaction}
                  transactionCount={transactions.length}
                />
              );
            })}
            {transactions.every(
              ({ description }) =>
                !description
                  .toLowerCase()
                  .includes(searchTerm.trim().toLowerCase()),
            ) && (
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
