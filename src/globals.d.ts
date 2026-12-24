declare global {
  interface Window {
    __WB_MANIFEST: readonly unknown[];
  }

  const accountModal: HTMLDialogElement;
  const transactionModal: HTMLDialogElement;
  const deleteAccountModal: HTMLDialogElement;
  const deleteTransactionModal: HTMLDialogElement;
}

export {};
