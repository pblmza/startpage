export interface ThemeSettings {
	preferredLight: string;
	preferredDark: string;
}

const STORAGE_KEY = 'startpage_theme_preferences';

const defaultSettings: ThemeSettings = {
	preferredLight: 'latte',
	preferredDark: 'dracula-dark'
};

export function getThemeSettings(): ThemeSettings {
	const saved = localStorage.getItem(STORAGE_KEY);
	if (!saved) return defaultSettings;
	try {
		return JSON.parse(saved) as ThemeSettings;
	} catch {
		return defaultSettings;
	}
}

export function saveThemeSettings(settings: ThemeSettings): void {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
	applyCurrentTheme();
}

const MODE_KEY = 'startpage_theme_mode'; // 'auto' | 'light' | 'dark'

export function getThemeMode(): 'auto' | 'light' | 'dark' {
	return (localStorage.getItem(MODE_KEY) as 'auto' | 'light' | 'dark') || 'auto';
}

export function cycleThemeMode(): void {
	const order = ['auto', 'light', 'dark'] as const;
	const next = order[(order.indexOf(getThemeMode()) + 1) % order.length];
	localStorage.setItem(MODE_KEY, next);
	applyCurrentTheme();
}

function updateModeButton(): void {
	const btn = document.getElementById('theme-mode-toggle');
	if (!btn) return;
	const mode = getThemeMode();
	const labels: Record<string, string> = {
		auto: 'Theme: Auto (system)',
		light: 'Theme: Light',
		dark: 'Theme: Dark'
	};
	btn.setAttribute('title', labels[mode]);
	btn.setAttribute('aria-label', labels[mode]);
	btn.dataset.mode = mode;
}

export function applyCurrentTheme(): void {
	const settings = getThemeSettings();
	const mode = getThemeMode();
	const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
	const themeToApply = mode === 'light'
		? settings.preferredLight
		: (mode === 'dark' || systemPrefersDark) ? settings.preferredDark : settings.preferredLight;
	document.documentElement.setAttribute('data-theme', themeToApply);
	updateModeButton();
}

export function initThemes(): void {
	applyCurrentTheme();
	document.getElementById('theme-mode-toggle')?.addEventListener('click', cycleThemeMode);
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
		applyCurrentTheme();
	});
}
