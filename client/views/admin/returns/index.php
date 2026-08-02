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
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">Return Requests</h1>
        <p class="admin-page-desc">Review, approve, or reject customer product return submissions.</p>
    </div>
</div>
<div class="admin-filter-bar">
    <a href="index.php?status=all" class="admin-filter-chip <?php echo $statusFilter === 'all' ? 'active' : ''; ?>">All Requests</a>
    <a href="index.php?status=requested" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'requested' ? 'active' : ''; ?>">Requested</a>
    <a href="index.php?status=approved" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'approved' ? 'active' : ''; ?>">Approved</a>
    <a href="index.php?status=processing" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'processing' ? 'active' : ''; ?>">Processing</a>
    <a href="index.php?status=completed" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'completed' ? 'active' : ''; ?>">Completed</a>
    <a href="index.php?status=rejected" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'rejected' ? 'active' : ''; ?>">Rejected</a>
    <a href="index.php?status=cancelled" class="admin-filter-chip <?php echo strtolower($statusFilter) === 'cancelled' ? 'active' : ''; ?>">Cancelled</a>
</div>
<div class="admin-card">
    <?php if (count($returns) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Return ID</th>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Reason</th>
                        <th>Submitted Date</th>
                        <th>Status</th>
                        <th style="text-align: center;">Action</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($returns as $ret): ?>
                        <tr>
                            <td><strong>
                            <td>
                                <a href="../orders/order-details.php?id=<?php echo $ret['order_id']; ?>" style="color: var(--primary-color); text-decoration: none; font-weight: 500;">
                                    Order
                                </a>
                                <div style="font-size: 0.8rem; color: var(--text-secondary-color);">â‚¹<?php echo number_format($ret['total_amount'], 2); ?></div>
                            </td>
                            <td>
                                <strong style="font-weight: 500;"><?php echo sanitizeInput($ret['user_name']); ?></strong>
                                <div style="font-size: 0.8rem; color: var(--text-secondary-color);"><?php echo sanitizeInput($ret['user_email']); ?></div>
                            </td>
                            <td>
                                <span style="font-weight: 500;"><?php echo sanitizeInput($ret['reason']); ?></span>
                                <?php if ($ret['comments']): ?>
                                    <div style="font-size: 0.8rem; color: var(--text-secondary-color); max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                        "<?php echo sanitizeInput($ret['comments']); ?>"
                                    </div>
                                <?php endif; ?>
                            </td>
                            <td><?php echo date('M d, Y H:i', strtotime($ret['created_at'])); ?></td>
                            <td>
                                <?php
                                $retStatus = strtolower(sanitizeInput($ret['status']));
                                $badgeClass = 'admin-badge-info';
                                if ($retStatus === 'requested') $badgeClass = 'admin-badge-warning';
                                elseif ($retStatus === 'approved') $badgeClass = 'admin-badge-info';
                                elseif ($retStatus === 'processing') $badgeClass = 'admin-badge-purple';
                                elseif ($retStatus === 'completed') $badgeClass = 'admin-badge-success';
                                elseif ($retStatus === 'rejected' || $retStatus === 'cancelled') $badgeClass = 'admin-badge-danger';
                                ?>
                                <span class="admin-badge <?php echo $badgeClass; ?>">
                                    <?php echo sanitizeInput($ret['status']); ?>
                                </span>
                            </td>
                            <td style="text-align: center;">
                                <button type="button" class="btn-action-sm btn-manage-return" data-return='<?php echo htmlspecialchars(json_encode($ret), ENT_QUOTES, 'UTF-8'); ?>'>
                                    <span class="material-symbols-rounded" style="font-size: 1.1rem;">edit</span> Manage
                                </button>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="admin-empty-state">
            <div class="admin-empty-icon">
                <span class="material-symbols-rounded">assignment_return</span>
            </div>
            <h3 class="admin-empty-title">No return requests found</h3>
            <p class="admin-empty-desc">There are currently no return requests matching the selected filter.</p>
        </div>
    <?php endif; ?>
</div>
<div class="modal-overlay" id="adminReturnModal">
    <div class="modal-card">
        <div class="modal-header">
            <h3><span class="material-symbols-rounded">edit_note</span> Manage Return Request</h3>
            <button type="button" class="modal-close-btn" id="closeAdminReturnModal">&times;</button>
        </div>
        <form action="<?php echo $projectRoot; ?>server/api/admin/returns.php" method="POST" id="form-admin-update-return">
            <div class="modal-body">
                <input type="hidden" name="csrf_token" value="<?php echo generateCSRFToken(); ?>">
                <input type="hidden" name="return_id" id="admin_modal_return_id" value="">
                <div id="admin_return_lock_banner" style="display:none; background-color: #fff4e5; border: 1px solid #ffe0b2; color: #b76e00; padding: 0.85rem 1rem; border-radius: 8px; font-size: 0.85rem; margin-bottom: 1.25rem; font-weight: 500;">
                    <span class="material-symbols-rounded" style="vertical-align:middle; font-size:1.1rem; margin-right:4px;">lock</span>
                    This return request is finalized (<strong id="lock_status_name">Completed</strong>) and cannot be modified.
                </div>
                <div style="background-color: #f8fafc; padding: 1rem; border-radius: 12px; margin-bottom: 1.25rem; border: 1px solid rgba(0,0,0,0.06);">
                    <div style="display:flex; justify-space-between; margin-bottom:0.5rem;">
                        <span style="font-size:0.85rem; color:var(--text-secondary-color);">Return ID: <strong id="admin_disp_return_id">
                        <span style="font-size:0.85rem; color:var(--text-secondary-color);">Order ID: <strong id="admin_disp_order_id">
                    </div>
                    <div style="font-size:0.9rem;">Customer: <strong id="admin_disp_customer"></strong></div>
                    <div style="font-size:0.9rem;">Reason: <strong id="admin_disp_reason" style="color:#c5221f;"></strong></div>
                    <div style="font-size:0.85rem; color:var(--text-secondary-color); margin-top:0.25rem;" id="admin_disp_comments"></div>
                </div>
                <div class="admin-form-group">
                    <label for="admin_status_select" class="admin-label">Update Status <span style="color:#c5221f;">*</span></label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon">tune</span>
                        <select id="admin_status_select" name="status" class="admin-search-input" style="max-width: none; background-color: #fff;" required>
                            <option value="Requested">Requested</option>
                            <option value="Approved">Approved (Awaiting Item Receive)</option>
                            <option value="Processing">Processing (Inspecting Item)</option>
                            <option value="Completed">Completed (Item Refunded)</option>
                            <option value="Rejected">Rejected</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                    </div>
                </div>
                <div class="admin-form-group">
                    <label for="admin_notes_input" class="admin-label">Admin Remarks / Instructions for Customer</label>
                    <div class="admin-input-wrapper">
                        <span class="material-symbols-rounded admin-input-icon admin-input-icon-top">notes</span>
                        <textarea id="admin_notes_input" name="admin_notes" class="admin-search-input" rows="4" placeholder="Enter instructions or reasons for approval/rejection..." style="max-width: none; min-height: 100px; padding: 0.75rem 1rem 0.75rem 2.85rem; resize: vertical; border-radius: 12px;"></textarea>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="admin-btn admin-btn-secondary" id="cancelAdminReturnModal">Cancel</button>
                <button type="submit" class="admin-btn admin-btn-primary" id="submitAdminReturnBtn">Update Return Status</button>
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
