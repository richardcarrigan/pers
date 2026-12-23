import { useMutation } from '@apollo/client/react';
import { extractClosestEdge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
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
import { useEffect } from 'react';

import Transaction from '../components/Transaction';
import { UPDATE_ACCOUNT } from '../graphQL/mutations';

const TransactionList = ({ account, setTransactionFormData }) => {
  const { _id: accountId, name, balance, transactions } = account;

  const [updateAccount] = useMutation(UPDATE_ACCOUNT);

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

          const updatedTransactions = reorder({
            list: transactions,
            startIndex: sourceIndex,
            finishIndex,
          }).map((transaction) => {
            const { __typename, ...reducedTransaction } = transaction;
            return reducedTransaction;
          });

          const updatedAccount = {
            accountId,
            name,
            balance,
            transactions: updatedTransactions,
          };

          updateAccount({
            variables: updatedAccount,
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
        },
      }),
    [accountId, balance, name, transactions, updateAccount],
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
                  setTransactionFormData={setTransactionFormData}
                  transaction={transaction}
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
