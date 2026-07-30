<?php
$pageTitle = "Return Requests Management";
$pageName = "Returns";

require_once __DIR__ . '/../includes/admin-header.php';
require_once dirname(__DIR__, 2) . '/../server/config/database.php';
require_once dirname(__DIR__, 2) . '/../server/helpers/utils.php';

$db = getDatabaseConnection();
ensureReturnRequestsTableExists($db);

$statusFilter = isset($_GET['status']) ? trim($_GET['status']) : 'all';

try {
    $query = "
        SELECT r.*, u.full_name as user_name, u.email as user_email, u.phone_number as user_phone,
               o.order_date, o.total_amount, o.status as order_status, o.payment_method
        FROM return_requests r
        JOIN users u ON r.user_id = u.id
        JOIN orders o ON r.order_id = o.order_id
    ";

    $params = [];
    if (!empty($statusFilter) && $statusFilter !== 'all') {
        $query .= " WHERE r.status = :status";
        $params['status'] = ucfirst($statusFilter);
    }

    $query .= " ORDER BY r.created_at DESC";

    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $returns = $stmt->fetchAll();

} catch (PDOException $e) {
    error_log("Admin returns query error: " . $e->getMessage());
    $returns = [];
}
?>

<style>
.returns-filter-bar {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
}

.filter-chip {
    padding: 0.5rem 1.2rem;
    border-radius: 50px;
    border: 1px solid var(--input-border);
    background-color: var(--background-body-color);
    color: var(--text-secondary-color);
    text-decoration: none;
    font-size: 0.9rem;
    font-weight: 500;
    transition: all 0.2s ease;
}

.filter-chip:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
}

.filter-chip.active {
    background-color: rgba(11, 87, 208, 0.08);
    border-color: var(--primary-color);
    color: var(--primary-color);
    font-weight: 600;
}

.admin-card {
    background-color: var(--background-body-color);
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 12px;
    padding: 1.5rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
}

.admin-table {
    width: 100%;
    border-collapse: collapse;
}

.admin-table th, .admin-table td {
    padding: 1rem;
    text-align: left;
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    font-size: 0.92rem;
}

.admin-table th {
    font-weight: 600;
    color: var(--text-secondary-color);
    text-transform: uppercase;
    font-size: 0.8rem;
    letter-spacing: 0.5px;
}

.return-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 50px;
    font-size: 0.78rem;
    font-weight: 600;
    text-transform: capitalize;
}

.return-badge.status-requested { background-color: #fff4e5; color: #b76e00; border: 1px solid #ffe0b2; }
.return-badge.status-approved { background-color: #e3f2fd; color: #0277bd; border: 1px solid #b3e5fc; }
.return-badge.status-processing { background-color: #f3e5f5; color: #7b1fa2; border: 1px solid #e1bee7; }
.return-badge.status-completed { background-color: #e8f5e9; color: #2e7d32; border: 1px solid #c8e6c9; }
.return-badge.status-rejected { background-color: #ffebee; color: #c62828; border: 1px solid #ffcdd2; }
.return-badge.status-cancelled { background-color: #f5f5f5; color: #616161; border: 1px solid #e0e0e0; }

.btn-action-sm {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-radius: 50px;
    border: 1px solid var(--input-border);
    background-color: var(--background-body-color);
    color: var(--text-primary-color);
    font-size: 0.82rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
}

.btn-action-sm:hover {
    border-color: var(--primary-color);
    color: var(--primary-color);
    background-color: rgba(11, 87, 208, 0.04);
}
</style>

<div class="admin-page-header" style="margin-bottom: 1.5rem;">
    <h1 style="font-size: 1.75rem; font-weight: 500; margin-bottom: 0.25rem;">Return Requests</h1>
    <p style="color: var(--text-secondary-color); font-size: 0.95rem;">Review, approve, or reject customer product return submissions.</p>
</div>

<div class="returns-filter-bar">
    <a href="index.php?status=all" class="filter-chip <?php echo $statusFilter === 'all' ? 'active' : ''; ?>">All Requests</a>
    <a href="index.php?status=requested" class="filter-chip <?php echo strtolower($statusFilter) === 'requested' ? 'active' : ''; ?>">Requested</a>
    <a href="index.php?status=approved" class="filter-chip <?php echo strtolower($statusFilter) === 'approved' ? 'active' : ''; ?>">Approved</a>
    <a href="index.php?status=processing" class="filter-chip <?php echo strtolower($statusFilter) === 'processing' ? 'active' : ''; ?>">Processing</a>
    <a href="index.php?status=completed" class="filter-chip <?php echo strtolower($statusFilter) === 'completed' ? 'active' : ''; ?>">Completed</a>
    <a href="index.php?status=rejected" class="filter-chip <?php echo strtolower($statusFilter) === 'rejected' ? 'active' : ''; ?>">Rejected</a>
    <a href="index.php?status=cancelled" class="filter-chip <?php echo strtolower($statusFilter) === 'cancelled' ? 'active' : ''; ?>">Cancelled</a>
</div>

<div class="admin-card">
    <?php if (count($returns) > 0): ?>
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Return ID</th>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Reason</th>
                    <th>Submitted Date</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($returns as $ret): ?>
                    <tr>
                        <td><strong>#RET-<?php echo $ret['return_id']; ?></strong></td>
                        <td>
                            <a href="../orders/order-details.php?id=<?php echo $ret['order_id']; ?>" style="color:#0b57d0; text-decoration:none; font-weight:500;">
                                Order
                            </a>
                            <div style="font-size:0.8rem; color:var(--text-secondary-color);">₹<?php echo number_format($ret['total_amount'], 2); ?></div>
                        </td>
                        <td>
                            <strong><?php echo sanitizeInput($ret['user_name']); ?></strong>
                            <div style="font-size:0.8rem; color:var(--text-secondary-color);"><?php echo sanitizeInput($ret['user_email']); ?></div>
                        </td>
                        <td>
                            <span style="font-weight:500;"><?php echo sanitizeInput($ret['reason']); ?></span>
                            <?php if ($ret['comments']): ?>
                                <div style="font-size:0.8rem; color:var(--text-secondary-color); max-width:240px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    "<?php echo sanitizeInput($ret['comments']); ?>"
                                </div>
                            <?php endif; ?>
                        </td>
                        <td><?php echo date('M d, Y H:i', strtotime($ret['created_at'])); ?></td>
                        <td>
                            <span class="return-badge status-<?php echo strtolower(sanitizeInput($ret['status'])); ?>">
                                <?php echo sanitizeInput($ret['status']); ?>
                            </span>
                        </td>
                        <td>
                            <button type="button" class="btn-action-sm btn-manage-return" data-return='<?php echo htmlspecialchars(json_encode($ret), ENT_QUOTES, 'UTF-8'); ?>'>
                                <span class="material-symbols-rounded" style="font-size:1.1rem;">edit</span> Manage
                            </button>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    <?php else: ?>
        <div style="text-align: center; padding: 3rem 1rem; color: var(--text-secondary-color);">
            <span class="material-symbols-rounded" style="font-size: 3.5rem; margin-bottom: 0.5rem; display: block;">assignment_return</span>
            <h3 style="font-family: var(--font-google), sans-serif; color: var(--text-primary-color); margin-bottom: 0.25rem;">No return requests found</h3>
            <p style="font-size: 0.9rem;">There are currently no return requests matching the selected filter.</p>
        </div>
    <?php endif; ?>
</div>

<div class="modal-overlay" id="adminReturnModal">
    <div class="modal-card">
        <div class="modal-header">
            <h3><span class="material-symbols-rounded">edit_note</span> Manage Return Request</h3>
            <button type="button" class="modal-close-btn" id="closeAdminReturnModal">&times;</button>
        </div>
        <form action="<?php echo $clientPrefix; ?>../server/api/admin/returns.php" method="POST" id="form-admin-update-return">
            <div class="modal-body">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="return_id" id="admin_modal_return_id" value="">

                <div id="admin_return_lock_banner" style="display:none; background-color: #fff4e5; border: 1px solid #ffe0b2; color: #b76e00; padding: 0.85rem 1rem; border-radius: 8px; font-size: 0.85rem; margin-bottom: 1.25rem; font-weight: 500;">
                    <span class="material-symbols-rounded" style="vertical-align:middle; font-size:1.1rem; margin-right:4px;">lock</span>
                    This return request is finalized (<strong id="lock_status_name">Completed</strong>) and cannot be modified.
                </div>

                <div style="background-color: var(--background-light-color); padding: 1rem; border-radius: 8px; margin-bottom: 1.25rem;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem;">
                        <span style="font-size:0.85rem; color:var(--text-secondary-color);">Return ID: <strong id="admin_disp_return_id">#</strong></span>
                        <span style="font-size:0.85rem; color:var(--text-secondary-color);">Order ID: <strong id="admin_disp_order_id">#</strong></span>
                    </div>
                    <div style="font-size:0.9rem;">Customer: <strong id="admin_disp_customer"></strong></div>
                    <div style="font-size:0.9rem;">Reason: <strong id="admin_disp_reason" style="color:#d93025;"></strong></div>
                    <div style="font-size:0.85rem; color:var(--text-secondary-color); margin-top:0.25rem;" id="admin_disp_comments"></div>
                </div>

                <div class="form-group" style="margin-bottom:1.25rem;">
                    <label for="admin_status_select" style="display:block; font-weight:500; font-size:0.9rem; margin-bottom:0.4rem;">Update Status <span style="color:red;">*</span></label>
                    <select id="admin_status_select" name="status" required>
                        <option value="Requested">Requested</option>
                        <option value="Approved">Approved (Awaiting Item Receive)</option>
                        <option value="Processing">Processing (Inspecting Item)</option>
                        <option value="Completed">Completed (Item Refunded)</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Cancelled">Cancelled</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="admin_notes_input" style="display:block; font-weight:500; font-size:0.9rem; margin-bottom:0.4rem;">Admin Remarks / Instructions for Customer</label>
                    <textarea id="admin_notes_input" name="admin_notes" rows="4" placeholder="Enter instructions or reasons for approval/rejection..."></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="modal-btn-secondary" id="cancelAdminReturnModal">Cancel</button>
                <button type="submit" class="btn-primary-action" id="submitAdminReturnBtn">Update Return Status</button>
            </div>
        </form>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', () => {
    const adminModal = document.getElementById('adminReturnModal');
    const closeAdminModal = document.getElementById('closeAdminReturnModal');
    const cancelAdminModal = document.getElementById('cancelAdminReturnModal');
    const formAdminUpdate = document.getElementById('form-admin-update-return');

    document.querySelectorAll('.btn-manage-return').forEach(btn => {
        btn.addEventListener('click', () => {
            const rawData = btn.getAttribute('data-return');
            if (!rawData) return;

            try {
                const ret = JSON.parse(rawData);
                document.getElementById('admin_modal_return_id').value = ret.return_id;
                document.getElementById('admin_disp_return_id').textContent = '#RET-' + ret.return_id;
                document.getElementById('admin_disp_order_id').textContent = '#' + ret.order_id;
                document.getElementById('admin_disp_customer').textContent = ret.user_name + ' (' + ret.user_email + ')';
                document.getElementById('admin_disp_reason').textContent = ret.reason;
                document.getElementById('admin_disp_comments').textContent = ret.comments ? ('Comments: ' + ret.comments) : 'No user comments.';

                const currentStatus = ret.status || 'Requested';
                document.getElementById('admin_status_select').value = currentStatus;
                document.getElementById('admin_notes_input').value = ret.admin_notes || '';

                const isFinal = ['Completed', 'Rejected', 'Cancelled'].includes(currentStatus);
                const lockBanner = document.getElementById('admin_return_lock_banner');
                const lockStatusName = document.getElementById('lock_status_name');
                const selectElem = document.getElementById('admin_status_select');
                const notesElem = document.getElementById('admin_notes_input');
                const submitBtn = document.getElementById('submitAdminReturnBtn');

                if (isFinal) {
                    if (lockStatusName) lockStatusName.textContent = currentStatus;
                    if (lockBanner) lockBanner.style.display = 'block';
                    selectElem.disabled = true;
                    notesElem.disabled = true;
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.style.opacity = '0.4';
                        submitBtn.style.cursor = 'not-allowed';
                    }
                } else {
                    if (lockBanner) lockBanner.style.display = 'none';
                    selectElem.disabled = false;
                    notesElem.disabled = false;
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.style.opacity = '1';
                        submitBtn.style.cursor = 'pointer';
                    }
                }

                adminModal.classList.add('active');
            } catch (err) {
                console.error(err);
            }
        });
    });

    const hideAdminModal = () => {
        adminModal.classList.remove('active');
    };

    if (closeAdminModal) closeAdminModal.addEventListener('click', hideAdminModal);
    if (cancelAdminModal) cancelAdminModal.addEventListener('click', hideAdminModal);

    if (formAdminUpdate) {
        formAdminUpdate.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('submitAdminReturnBtn');
            if (submitBtn && submitBtn.disabled) return;

            const formData = new FormData(formAdminUpdate);

            fetch(formAdminUpdate.getAttribute('action'), {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                if (typeof showCrudAlert === 'function') {
                    showCrudAlert(data.success ? 'success' : 'error', data.message);
                } else if (typeof showToast === 'function') {
                    showToast(data.message, data.success ? 'success' : 'error');
                }

                if (data.success) {
                    hideAdminModal();
                    setTimeout(() => window.location.reload(), 1200);
                }
            })
            .catch(err => {
                console.error(err);
                if (typeof showCrudAlert === 'function') {
                    showCrudAlert('error', 'An error occurred while updating return status.');
                }
            });
        });
    }
});
</script>

<?php require_once __DIR__ . '/../includes/admin-footer.php'; ?>