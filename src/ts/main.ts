import { initThemes, cycleThemeMode } from './themes';
import { initSettings } from './settings';
import { initWeather } from './weather';
import { initImageSwitcher } from './image-switcher';
import { initSearchEngine, loadShortcuts, updateSearchSuggestions, handleSearchKeyDown, handleSearch, clearSearchInput } from './search';
import { checkLocalServices } from './services';

function updateClockDisplay(): void {
	const dateTimeDisplay = document.getElementById('datetime-display');
	if (!dateTimeDisplay) return;

	const now = new Date();
	
	const weekday = now.toLocaleString('es-CL', { weekday: 'long' });
	const day = now.toLocaleString('es-CL', { day: '2-digit' });
	const month = now.toLocaleString('es-CL', { month: '2-digit' });
	const year = now.toLocaleString('es-CL', { year: 'numeric' });
	
	const timeString = now.toLocaleTimeString('es-CL', {
		hour12: false,
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	});

	dateTimeDisplay.textContent = `${weekday}, ${timeString} | ${day}/${month}/${year}`;
}

function initHelpModal(): void {
	const modal = document.getElementById('help-modal') as HTMLDialogElement | null;
	const toggleBtn = document.getElementById('help-toggle');
	const closeBtn = document.getElementById('help-close');

	if (!modal || !toggleBtn || !closeBtn) return;

	toggleBtn.addEventListener('click', () => modal.showModal());
	closeBtn.addEventListener('click', () => modal.close());

	modal.addEventListener('click', (event: MouseEvent) => {
		const rect = modal.getBoundingClientRect();
		const clickedInside = (
			rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
			rect.left <= event.clientX && event.clientX <= rect.left + rect.width
		);
		if (!clickedInside) {
			modal.close();
		}
	});
}

document.addEventListener('DOMContentLoaded', async () => {
	// En pantallas táctiles no enfocar el buscador al cargar: evita que se abra el teclado y que la página salte hacia abajo
	if (window.matchMedia('(pointer: coarse)').matches) {
		const si = document.getElementById('search-input') as HTMLInputElement | null;
		si?.blur();
		window.scrollTo(0, 0);
	}
	initThemes();
	initSettings();
	initWeather();
	initImageSwitcher();
	initSearchEngine();
	initHelpModal();
	await loadShortcuts();

	checkLocalServices();
	updateClockDisplay();
	setInterval(updateClockDisplay, 1000);

	const searchInput = document.getElementById('search-input') as HTMLInputElement | null;
	const settingsModal = document.getElementById('settings-modal') as HTMLDialogElement | null;
	const helpModal = document.getElementById('help-modal') as HTMLDialogElement | null;

	if (!searchInput) return;

	searchInput.addEventListener('input', () => {
		updateSearchSuggestions(searchInput.value);
	});

	document.addEventListener('keydown', (event: KeyboardEvent) => {
		if (document.activeElement?.tagName === 'SELECT') return;

		if (document.activeElement === searchInput) {
			const handledByDropdown = handleSearchKeyDown(event, searchInput);
			if (handledByDropdown) return;
		}

		if (event.key === 'Escape') {
			if (settingsModal?.open) settingsModal.close();
			if (helpModal?.open) helpModal.close();
		} else if (event.key === ' ' && document.activeElement !== searchInput) {
			event.preventDefault();
			searchInput.focus();
		} else if (event.key === 'Enter' && document.activeElement === searchInput) {
			event.preventDefault();
			handleSearch(searchInput.value);
		} else if (event.key === 'c' && event.ctrlKey) {
			event.preventDefault();
			clearSearchInput(searchInput);
		} else if (event.key.toLowerCase() === 's' && event.ctrlKey && event.shiftKey) {
			event.preventDefault();
			cycleThemeMode();
		}
	});
});
