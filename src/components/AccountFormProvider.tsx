'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

import type { AccountFormData, AccountFormSetter } from '../types';

interface AccountFormContextValue {
  accountFormData: AccountFormData;
  setAccountFormData: AccountFormSetter;
}

const AccountFormContext = createContext<AccountFormContextValue | null>(null);

export default function AccountFormProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [accountFormData, setAccountFormData] = useState<AccountFormData>({
    name: '',
    balance: '',
  });

  return (
    <AccountFormContext.Provider
      value={{ accountFormData, setAccountFormData }}
    >
      {children}
    </AccountFormContext.Provider>
  );
}

export function useAccountForm(): AccountFormContextValue {
  const context = useContext(AccountFormContext);

  if (!context) {
    throw new Error('useAccountForm must be used within AccountFormProvider');
  }

  return context;
}
