import {
  attachClosestEdge,
  extractClosestEdge,
} from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { DropIndicator } from '@atlaskit/pragmatic-drag-and-drop-react-drop-indicator/box';
import {
  draggable,
  dropTargetForElements,
} from '@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/utils/combine';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  Box,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  TableCell,
  TableRow,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import type { Transaction as TransactionModel, TransactionFormSetter } from '../types';

interface TransactionProps {
  balance: number;
  index: number;
  onMoveTransaction: (
    startIndex: number,
    finishIndex: number,
    copyDateFromNeighbor?: boolean,
  ) => void;
  setTransactionFormData: TransactionFormSetter;
  transaction: TransactionModel;
  transactionIndex: number;
  transactionCount: number;
}

export default function Transaction({
  balance,
  index,
  onMoveTransaction,
  setTransactionFormData,
  transaction,
  transactionIndex,
  transactionCount,
}: TransactionProps) {
  const { amount, description, type } = transaction;

  const [closestEdge, setClosestEdge] =
    useState<ReturnType<typeof extractClosestEdge>>(null);
  const rowRef = useRef<HTMLTableRowElement>(null);
  const dragHandleRef = useRef<HTMLSpanElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [menuAnchorEl, setMenuAnchorEl] =
    useState<HTMLElement | null>(null);
  const menuOpen = Boolean(menuAnchorEl);
  const menuId = `transaction-menu-${index}`;

  const closeMenu = () => setMenuAnchorEl(null);

  const handleMove = (destinationIndex: number) => {
    closeMenu();
    onMoveTransaction(index, destinationIndex);
  };

  useEffect(() => {
    const element = rowRef.current;
    const dragHandle = dragHandleRef.current;

    if (!element || !dragHandle) {
      return undefined;
    }

    return combine(
      draggable({
        element,
        dragHandle,
        getInitialData: () => ({ type: 'transaction', index }),
        onDragStart: () => setIsDragging(true),
        onDrop: () => setIsDragging(false),
      }),
      dropTargetForElements({
        element,
        getData: ({ input, element: targetElement }) =>
          attachClosestEdge(
            { type: 'transaction', index },
            {
              input,
              element: targetElement,
              allowedEdges: ['top', 'bottom'],
            },
          ),
        onDrag: ({ self, source }) => {
          if (
            source.data.type !== 'transaction' ||
            source.data.index === index
          ) {
            setClosestEdge(null);
            return;
          }
          setClosestEdge(extractClosestEdge(self.data));
        },
        onDragLeave: () => setClosestEdge(null),
        onDrop: () => setClosestEdge(null),
      }),
    );
  }, [index]);

  return (
    <TableRow
      ref={rowRef}
      sx={{
        '&:hover .transaction-drag-handle, &:focus-within .transaction-drag-handle':
          { opacity: 1 },
        '@media (hover: none) and (pointer: coarse)': {
          '& .transaction-drag-handle': {
            opacity: 1,
          },
        },
        opacity: isDragging ? 0.4 : 1,
      }}
    >
      <TableCell
        width="65%"
        sx={{ position: 'relative', pl: 6 }}
      >
        {closestEdge && (
          <DropIndicator
            edge={closestEdge}
            type="terminal-no-bleed"
          />
        )}
        <Box
          component="span"
          ref={dragHandleRef}
          className="transaction-drag-handle"
          aria-hidden="true"
          sx={{
            position: 'absolute',
            left: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'inline-flex',
            minWidth: 44,
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0,
            cursor: 'grab',
          }}
        >
          <DragIndicatorIcon fontSize="small" />
        </Box>
        <div>{description}</div>
      </TableCell>
      <TableCell
        width="30%"
        sx={{ position: 'relative' }}
      >
        {closestEdge && (
          <DropIndicator
            edge={closestEdge}
            type="no-terminal"
          />
        )}
        <div
          className="transAmount"
          style={{
            color: type === 'income' ? 'green' : 'inherit',
            textAlign: 'right',
          }}
        >
          {Intl.NumberFormat('en-us', {
            style: 'currency',
            currency: 'USD',
          }).format(type === 'income' ? amount : amount * -1)}
        </div>
        <div
          className="transBalance"
          style={{
            color: balance < 0 ? 'red' : undefined,
            textAlign: 'right',
          }}
        >
          {Intl.NumberFormat('en-us', {
            style: 'currency',
            currency: 'USD',
          }).format(balance)}
        </div>
      </TableCell>
      <TableCell
        align="right"
        width="5%"
        sx={{ position: 'relative' }}
      >
        {closestEdge && (
          <DropIndicator
            edge={closestEdge}
            type="no-terminal"
          />
        )}
        <IconButton
          aria-label={`Actions for ${description}`}
          aria-controls={menuOpen ? menuId : undefined}
          aria-haspopup="menu"
          aria-expanded={menuOpen ? 'true' : undefined}
          onClick={(event) => setMenuAnchorEl(event.currentTarget)}
        >
          <MoreVertIcon />
        </IconButton>

        <Menu
          id={menuId}
          anchorEl={menuAnchorEl}
          open={menuOpen}
          onClose={closeMenu}
        >
          <MenuItem
            disabled={description === 'Initial balance'}
            onClick={() => {
              closeMenu();

              if (description !== 'Initial balance') {
                setTransactionFormData({
                  index: transactionIndex,
                  ...transaction,
                });
                transactionModal.showModal();
              }
            }}
          >
            Edit
          </MenuItem>
          <MenuItem
            disabled={description === 'Initial balance'}
            onClick={() => {
              closeMenu();

              if (description !== 'Initial balance') {
                setTransactionFormData({
                  index: transactionIndex,
                  ...transaction,
                });
                deleteTransactionModal.showModal();
              }
            }}
          >
            Delete
          </MenuItem>

          <Divider />

          <MenuItem
            disabled={index === 0}
            onClick={() => handleMove(index - 1)}
          >
            Move up
          </MenuItem>
          <MenuItem
            disabled={index === transactionCount - 1}
            onClick={() => handleMove(index + 1)}
          >
            Move down
          </MenuItem>
        </Menu>
      </TableCell>
    </TableRow>
  );
}
