import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '@/services/apiClient';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { OrderConfirmationStage } from '@/features/checkout/components/OrderConfirmationStage';

export function OrderSuccessPage() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/api/orders.php?id=${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <LoadingState label="Loading receipt..." />;

  const initialView = searchParams.get('view') === 'invoice' ? 'invoice' : 'confirmation';
  return <OrderConfirmationStage order={order} initialView={initialView} />;
}
