import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Lock, Smartphone } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { SmartProductImage } from '@/components/ui/ProductImage';

const ORDER_STATUSES = [
  'Pending',
  'Processing',
  'Accepted',
  'Rejected',
  'Shipping',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const LINEAR_RAIL = ['Pending', 'Processing', 'Accepted', 'Shipping', 'Out for Delivery', 'Delivered'];
const IRREVERSIBLE_STATUSES = ['Cancelled', 'Rejected'];

export function AdminOrderDetailPage({ orderIdProp }) {
  const params = useParams();
  const id = orderIdProp ?? params.id;
  const ws = useAdminWorkspace();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [shipCarrier, setShipCarrier] = useState('Blue Dart Express');
  const [shipTracking, setShipTracking] = useState('');
  const [shipUrl, setShipUrl] = useState('');
  const [shipEta, setShipEta] = useState('');
  const [shipStatus, setShipStatus] = useState('In Transit');
  const [savingShip, setSavingShip] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/orders.php?id=${encodeURIComponent(id)}`);
      setOrder(res.order);
      setSelectedStatus(res.order.status);
      if (res.order.shipment) {
        setShipCarrier(res.order.shipment.carrier_name || 'Blue Dart Express');
        setShipTracking(res.order.shipment.tracking_number || '');
        setShipUrl(res.order.shipment.tracking_url || '');
        setShipEta(res.order.shipment.estimated_delivery || '');
        setShipStatus(res.order.shipment.shipment_status || 'In Transit');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveShipment = async (e) => {
    e.preventDefault();
    setSavingShip(true);
    try {
      await api.post('/api/admin/orders.php', {
        action: 'save_shipment',
        order_id: Number(id),
        carrier_name: shipCarrier,
        tracking_number: shipTracking,
        tracking_url: shipUrl,
        estimated_delivery: shipEta,
        shipment_status: shipStatus,
      });
      showToast('Shipment tracking saved', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingShip(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const executeUpdate = async () => {
    setUpdating(true);
    try {
      await api.post('/api/admin/orders.php', {
        order_id: Number(id),
        status: selectedStatus,
      });
      showToast('Status updated', 'success');
      setConfirmOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateSubmit = (e) => {
    e.preventDefault();
    if (IRREVERSIBLE_STATUSES.includes(selectedStatus)) {
      setConfirmOpen(true);
      return;
    }
    executeUpdate();
  };

  if (loading) return <LoadingState label="Loading order details..." />;
  if (!order) {
    return (
      <div className="rounded-control border border-line bg-surface p-10 text-center">
        <p className="text-ink-muted">Order not found.</p>
        <button
          type="button"
          onClick={() => ws?.openSection('orders')}
          className="mt-4 inline-flex cursor-pointer text-[14px] font-semibold text-brand"
        >
          Back to orders
        </button>
      </div>
    );
  }

  const isLocked =
    ['returned', 'return processing', 'cancelled'].includes(String(order.status).toLowerCase()) ||
    Boolean(
      order.latest_return &&
        ['Requested', 'Approved', 'Processing', 'Completed'].includes(order.latest_return.status)
    );

  const railIdx = LINEAR_RAIL.indexOf(order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => ws?.openSection('orders')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to orders
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink tabular-nums">
              Order #{order.order_id}
            </h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-0.5 text-[13px] text-ink-muted tabular-nums">
            Placed {formatDate(order.order_date, true)}
          </p>
        </div>

        <Link
          to={`/orders/${order.order_id}/invoice`}
          target="_blank"
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
        >
          <FileText className="h-4 w-4" /> Open invoice
        </Link>
      </div>

      {/* Horizontal Order State Rail */}
      {railIdx >= 0 && (
        <div className="rounded-control border border-line bg-surface p-5">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {LINEAR_RAIL.map((step, idx) => (
              <div key={step}>
                <div className={`h-1 w-full rounded-full ${idx <= railIdx ? 'bg-brand' : 'bg-surface-sunk'}`} />
                <p className={`mt-1.5 text-[12px] font-medium ${idx <= railIdx ? 'text-ink' : 'text-ink-subtle'}`}>
                  {step}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-plinth border border-line bg-surface lg:col-span-2">
          <h2 className="border-b border-line px-5 py-4 font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
            Line items
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-4 py-3 text-center">Qty</th>
                  <th className="px-4 py-3 text-right">Unit price</th>
                  <th className="px-5 py-3 text-right">Line total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {order.items.map((item) => (
                  <tr key={item.order_item_id}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-canvas">
                          {item.image_src ? (
                            <SmartProductImage
                              src={item.image_src}
                              alt=""
                              paddingClass="p-1"
                              disableZoom
                            />
                          ) : (
                            <Smartphone className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{item.product_name}</p>
                          <p className="truncate text-[12px] text-ink-muted">
                            {formatVariantLabel(item)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center text-ink tabular-nums">{item.quantity}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right text-ink-muted tabular-nums">
                      {formatINR(item.price_per_item)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-ink tabular-nums">
                      {formatINR(item.price_per_item * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end border-t border-line px-5 py-4">
            <dl className="w-full max-w-xs space-y-2 text-[14px]">
              <div className="flex justify-between text-ink-muted">
                <dt>Subtotal</dt>
                <dd className="tabular-nums text-ink">{formatINR(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-ink-muted">
                <dt>Shipping</dt>
                <dd className="tabular-nums text-ink">
                  {Number(order.shipping_cost) === 0 ? 'Free' : formatINR(order.shipping_cost)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[16px] font-semibold text-ink">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(order.total_amount)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-plinth border border-line bg-surface p-5">
            <h2 className="mb-3 font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
              Update status
            </h2>
            {isLocked ? (
              <div className="flex items-start gap-2.5 rounded-card bg-warn-soft p-3.5 text-[13px] text-warn">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Status changes are locked due to an active return or cancellation.</span>
              </div>
            ) : (
              <form onSubmit={handleUpdateSubmit} className="space-y-3">
                <div>
                  <label htmlFor="ord-status-select" className="mb-1.5 block text-[12px] font-medium text-ink-muted">
                    Fulfillment state
                  </label>
                  <select
                    id="ord-status-select"
                    name="order_status"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="input-field"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={updating || selectedStatus === order.status}
                  className="btn-primary w-full disabled:bg-surface-sunk disabled:text-ink-subtle disabled:opacity-100"
                >
                  {updating ? 'Saving...' : 'Save status'}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-plinth border border-line bg-surface p-5 text-[14px]">
            <h2 className="mb-3 font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
              Customer &amp; shipping
            </h2>
            <p className="font-semibold text-ink">{order.full_name}</p>
            <p className="text-ink-muted">{order.email}</p>
            {order.phone_number && <p className="text-ink-muted tabular-nums">{order.phone_number}</p>}
            <p className="mt-3 whitespace-pre-line rounded-card bg-canvas p-3 text-[13px] text-ink-muted">
              {order.shipping_address}
            </p>
            <div className="mt-3 space-y-1 border-t border-line pt-3 text-[13px] text-ink-muted">
              <p>
                Payment: <strong className="text-ink">{formatPaymentMethod(order.payment_method)}</strong>
              </p>
              <p>
                Payment status: <strong className="text-ink">{order.payment_status}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-plinth border border-line bg-surface p-5">
            <h2 className="mb-3 font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
              Shipment tracking
            </h2>
            <form onSubmit={handleSaveShipment} className="space-y-3">
              <div>
                <label htmlFor="ship-carrier" className="mb-1 block text-[12px] font-medium text-ink-muted">
                  Carrier
                </label>
                <input
                  id="ship-carrier"
                  name="carrier_name"
                  type="text"
                  placeholder="Blue Dart Express"
                  value={shipCarrier}
                  onChange={(e) => setShipCarrier(e.target.value)}
                  className="input-field min-h-10"
                />
              </div>
              <div>
                <label htmlFor="ship-tracking" className="mb-1 block text-[12px] font-medium text-ink-muted">
                  Tracking / AWB number
                </label>
                <input
                  id="ship-tracking"
                  name="tracking_number"
                  type="text"
                  placeholder="AWB number"
                  value={shipTracking}
                  onChange={(e) => setShipTracking(e.target.value)}
                  className="input-field min-h-10 font-mono text-[13px]"
                />
              </div>
              <div>
                <label htmlFor="ship-url" className="mb-1 block text-[12px] font-medium text-ink-muted">
                  Tracking URL <span className="font-normal text-ink-subtle">(optional)</span>
                </label>
                <input
                  id="ship-url"
                  name="tracking_url"
                  type="url"
                  placeholder="https://..."
                  value={shipUrl}
                  onChange={(e) => setShipUrl(e.target.value)}
                  className="input-field min-h-10 text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="ship-eta" className="mb-1 block text-[12px] font-medium text-ink-muted">
                    Est. delivery
                  </label>
                  <input
                    id="ship-eta"
                    name="estimated_delivery"
                    type="date"
                    value={shipEta}
                    onChange={(e) => setShipEta(e.target.value)}
                    className="input-field min-h-10 px-2.5 text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor="ship-status" className="mb-1 block text-[12px] font-medium text-ink-muted">
                    Status
                  </label>
                  <select
                    id="ship-status"
                    name="shipment_status"
                    value={shipStatus}
                    onChange={(e) => setShipStatus(e.target.value)}
                    className="input-field min-h-10 px-2.5 text-[13px]"
                  >
                    <option value="Pending Dispatch">Pending Dispatch</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingShip}
                className="btn-primary w-full"
              >
                {savingShip ? 'Saving...' : 'Save shipment'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeUpdate}
        title={`Mark order #${order.order_id} as ${selectedStatus}?`}
        description="This status change cannot be undone. Non-COD payments automatically update to Refunded."
        confirmLabel={`Set ${selectedStatus}`}
        tone="danger"
        busy={updating}
      />
    </div>
  );
}
