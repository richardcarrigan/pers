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
} from '@mui/material';
import { useCallback, useEffect } from 'react';

import Transaction from '../components/Transaction';
import { UPDATE_ACCOUNT } from '../graphQL/mutations';

const TransactionList = ({ account, setTransactionFormData }) => {
  const { _id: accountId, name, balance, transactions } = account;

  const [updateAccount] = useMutation(UPDATE_ACCOUNT);

  const moveTransaction = useCallback(
    (startIndex, finishIndex) => {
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
            moveTransaction(sourceIndex, finishIndex);
          }
        },
      }),
    [moveTransaction],
  );

  let runningBalance = balance;

  return (
    <>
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
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
};

export default TransactionList;
