<?php
$pageTitle = "User Profiles";
$pageName = "Users";
include dirname(__DIR__) . '/includes/admin-header.php';
require_once dirname(__DIR__, 4) . '/server/config/database.php';
$db = getDatabaseConnection();
$search = isset($_GET['search']) ? trim($_GET['search']) : '';
try {
    if ($search !== '') {
        $stmt = $db->prepare("
            SELECT * FROM users
            WHERE full_name LIKE :search1
               OR email LIKE :search2
               OR phone_number LIKE :search3
            ORDER BY created_at DESC
        ");
        $stmt->execute([
            'search1' => "%$search%",
            'search2' => "%$search%",
            'search3' => "%$search%"
        ]);
    } else {
        $stmt = $db->query("SELECT * FROM users ORDER BY created_at DESC");
    }
    $usersList = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log("Users query error: " . $e->getMessage());
    $usersList = [];
}
?>
<div class="admin-page-header">
    <div>
        <h1 class="admin-page-title">User Profiles</h1>
        <p class="admin-page-desc">A list of all registered users on your store. Click to view order history, reviews, and wishlist.</p>
    </div>
</div>
<div class="admin-card">
    <div class="admin-controls-bar">
        <form action="" method="GET" class="admin-search-wrapper">
            <span class="material-symbols-rounded admin-search-icon">search</span>
            <input type="text" name="search" class="admin-search-input" placeholder="Search user by name, email, or phone..." value="<?php echo sanitizeInput($search); ?>">
        </form>
    </div>
    <?php if (count($usersList) > 0): ?>
        <div class="admin-table-wrapper">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th style="width: 90px;">User ID</th>
                        <th>Name</th>
                        <th>Email Address</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Joined Date</th>
                        <th style="width: 100px; text-align: center;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($usersList as $userRow): ?>
                        <tr>
                            <td><strong>
                            <td>
                                <div style="display: flex; align-items: center; gap: 0.75rem;">
                                    <div class="admin-user-avatar">
                                        <?php echo substr(sanitizeInput($userRow['full_name']), 0, 1); ?>
                                    </div>
                                    <strong style="font-weight: 500;"><?php echo sanitizeInput($userRow['full_name']); ?></strong>
                                </div>
                            </td>
                            <td><?php echo sanitizeInput($userRow['email']); ?></td>
                            <td>
                                <?php echo !empty($userRow['phone_number']) ? sanitizeInput($userRow['phone_number']) : '<span style="color: var(--text-secondary-color); font-style: italic;">â€”</span>'; ?>
                            </td>
                            <td>
                                <?php if ((int)$userRow['is_admin'] === 1): ?>
                                    <span class="admin-badge admin-badge-success">Administrator</span>
                                <?php else: ?>
                                    <span class="admin-badge admin-badge-info">Customer</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php echo date('M d, Y', strtotime($userRow['created_at'])); ?>
                            </td>
                            <td style="text-align: center;">
                                <div class="admin-action-btn-group" style="justify-content: center;">
                                    <a href="user-details.php?id=<?php echo $userRow['id']; ?>" class="btn-icon" title="View Profile Details">
                                        <span class="material-symbols-rounded">visibility</span>
                                    </a>
                                </div>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php else: ?>
        <div class="admin-empty-state">
            <div class="admin-empty-icon">
                <span class="material-symbols-rounded">group</span>
            </div>
            <h3 class="admin-empty-title">No users found</h3>
            <p class="admin-empty-desc">No user profiles matched your search criteria.</p>
        </div>
    <?php endif; ?>
</div>
<?php include dirname(__DIR__) . '/includes/admin-footer.php'; ?>
