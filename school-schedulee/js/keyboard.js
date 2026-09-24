// ==================== ГОРЯЧИЕ КЛАВИШИ ====================
function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeLoginModal();
            document.getElementById('contextMenu').classList.remove('active');
        }
        if (e.key === 'Enter' && document.getElementById('loginModal').classList.contains('active')) {
            performLogin();
        }
    });
}