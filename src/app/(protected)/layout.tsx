import AccountFormProvider from '../../components/AccountFormProvider';
import Footer from '../../components/Footer';
import Header from '../../components/Header';
import PrivateRoute from '../../components/PrivateRoute';

export default function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Header />
      <main>
        <PrivateRoute>
          <AccountFormProvider>{children}</AccountFormProvider>
        </PrivateRoute>
      </main>
      <Footer />
    </>
  );
}
