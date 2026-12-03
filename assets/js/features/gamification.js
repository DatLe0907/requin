    // =========================================================================
    // GAMIFICATION: STREAK & XP SYSTEM
    // =========================================================================
    function getTodayIsoVn() {
        const nowVn = new Date(Date.now() + 7 * 3600 * 1000);
        return nowVn.toISOString().slice(0, 10);
    }

    function recordDailyStreak() {
        try {
            const today = getTodayIsoVn();
            const lastDate = localStorage.getItem('fr_duo_last_active');
            let streak = parseInt(localStorage.getItem('fr_duo_streak') || '0', 10);
            if (!lastDate) {
                streak = 1;
            } else if (lastDate !== today) {
                const diffDays = Math.round((new Date(today) - new Date(lastDate)) / 86400000);
                streak = (diffDays === 1) ? streak + 1 : 1;
            }
            localStorage.setItem('fr_duo_last_active', today);
            localStorage.setItem('fr_duo_streak', String(streak));
        } catch (e) {}
    }

    function getXpTotal() { return learning.xp; }

    function updateGamifyHeader() {
        let streak = 1;
        try { streak = parseInt(localStorage.getItem('fr_duo_streak') || '1', 10); } catch { /* Browser storage unavailable. */ }
        const xp = getXpTotal();
        const sEl = document.getElementById('streakCounter');
        const xEl = document.getElementById('xpCounter');
        if (sEl) sEl.innerHTML = `${requinIcon('flame')}<span>${Number.isFinite(streak)?streak:1} ngày</span>`;
        if (xEl) xEl.innerHTML = `${requinIcon('zap')}<span>${xp} XP</span>`;
    }

