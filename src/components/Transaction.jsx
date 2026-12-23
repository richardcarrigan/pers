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

export default function Transaction({
  balance,
  index,
  onMoveTransaction,
  setTransactionFormData,
  transaction,
  transactionCount,
}) {
  const { amount, description, startDate, type } = transaction;

  const [closestEdge, setClosestEdge] = useState(null);
  const rowRef = useRef(null);
  const dragHandleRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const menuOpen = Boolean(menuAnchorEl);
  const menuId = `transaction-menu-${index}`;

  const closeMenu = () => setMenuAnchorEl(null);

  const handleMove = (destinationIndex) => {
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

  const options = {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    year: 'numeric',
    day: 'numeric',
  };

  const startDateFormatted = new Intl.DateTimeFormat('en-US', options).format(
    new Date(Number(startDate)),
  );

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
        <div className="transDate">{startDateFormatted}</div>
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
          style={{ color: balance < 0 && 'red', textAlign: 'right' }}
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
                setTransactionFormData({ index, ...transaction });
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
                setTransactionFormData({ index, ...transaction });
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
