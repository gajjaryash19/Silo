import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '@/services/apiClient';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { BrandMark } from '@/components/ui/BrandMark';
import { TaxInvoiceSheet } from '@/features/checkout/components/TaxInvoiceSheet';

export function InvoicePage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/orders.php?id=${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <LoadingState label="Generating invoice..." />;
  if (error || !order) {
    return (
      <div className="wrap py-24 text-center">
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">
          Invoice unavailable
        </h1>
        <p className="mt-2 text-[14px] text-ink-muted">{error || 'Unauthorized or not found.'}</p>
        <Link to="/profile?tab=orders" className="btn-primary btn-lg mt-7">
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas print:bg-white">
      <header className="no-print glass-chrome sticky top-0 z-40 border-b border-line">
        <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Link
            to="/profile?tab=orders"
            className="inline-flex min-h-11 items-center gap-1.5 justify-self-start text-[13.5px] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Back to orders</span>
            <span className="sm:hidden">Orders</span>
          </Link>

          <div className="flex items-center gap-2 justify-self-center text-ink">
            <BrandMark className="h-4.5 w-4.5" animate={false} />
            <span className="text-[13px] font-semibold tracking-[-0.02em]">
              {order.invoice ? 'Tax Invoice' : 'Receipt'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn-dark btn-sm min-h-10 justify-self-end px-4"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span className="hidden sm:inline">Print / Save PDF</span>
            <span className="sm:hidden">Print</span>
          </button>
        </div>
      </header>

      <main className="px-4 py-8 sm:py-12 print:p-0">
        <TaxInvoiceSheet order={order} />
      </main>
    </div>
  );
}
