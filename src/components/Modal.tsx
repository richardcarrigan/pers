import { Button } from '@mui/material';
import type { FormEventHandler, ReactNode } from 'react';

interface ModalProps {
  id: string;
  heading: string;
  submitHandler: FormEventHandler<HTMLFormElement>;
  cancelHandler?: () => void;
  children: ReactNode;
}

const Modal = ({
  id,
  heading,
  submitHandler,
  cancelHandler,
  children,
}: ModalProps) => {
  return (
    <dialog id={id} className='modal'>
      <h1>{heading}</h1>
      <form method='dialog'
        onSubmit={submitHandler}
      >
        {children}
        <div className='btnGroup'>
          <Button variant='contained' type='submit' value='default'>Submit</Button>
          <Button
            variant='outlined' value='cancel'
            onClick={() => {
              if (cancelHandler) {
                cancelHandler();
              }
              (document.getElementById(id) as HTMLDialogElement | null)?.close();
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    </dialog>
  );
};
export default Modal;
