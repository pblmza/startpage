interface ShortcutItem {
	name: string;
	url: string;
}

let shortcutsList: ShortcutItem[] = [];
let currentFilteredSuggestions: ShortcutItem[] = [];
let activeSuggestionIndex: number = -1;

const SEARCH_PREFIXES: Record<string, string> = {
	's/': '',
	'r/': 'https://www.reddit.com/search/?q=',
	'g/': 'https://gemini.google.com/app?q=',
	'y/': 'https://www.youtube.com/search/?q=',
	'i/': 'https://www.google.com/search?tbm=isch&q='
};

const PREFIX_DESCRIPTIONS: Record<string, string> = {
	's/': 'Default Web Search',
	'r/': 'Reddit',
	'g/': 'Gemini',
	'y/': 'YouTube',
	'i/': 'Google Images',
};

export function getSavedSearchEngine(): string {
	return localStorage.getItem('selectedSearchEngine') || 'https://www.google.cl/search?q=';
}

function applyDefaultPlaceholder(inputElement: HTMLInputElement): void {
	const engineUrl = getSavedSearchEngine();
	let engineName = 'Google';
	if (engineUrl.includes('duckduckgo.com')) {
		engineName = 'DuckDuckGo';
	} else if (engineUrl.includes('search.brave.com')) {
		engineName = 'Brave Search';
	}
	inputElement.placeholder = `Search with ${engineName}`;
}

export function initSearchEngine(): void {
	const selectElement = document.getElementById('search-engine-select') as HTMLSelectElement | null;
	const inputElement = document.getElementById('search-input') as HTMLInputElement | null;

	if (!inputElement) return;

	const savedEngine = getSavedSearchEngine();
	if (selectElement) {
		selectElement.value = savedEngine;
	}
	
	applyDefaultPlaceholder(inputElement);

	if (selectElement) {
		selectElement.addEventListener('change', () => {
			localStorage.setItem('selectedSearchEngine', selectElement.value);
			if (!inputElement.classList.contains('has-prefix')) {
				applyDefaultPlaceholder(inputElement);
			}
		});
	}
}

export function clearSearchInput(inputElement: HTMLInputElement): void {
	inputElement.value = '';
	inputElement.focus();
	updateSearchSuggestions('');
}

export function loadShortcuts(): void {
	const localShortcuts: [string, string][] = [
		// ~/intereses
		['TONE3000', 'https://www.tone3000.com/'],
		['r/Bass', 'https://www.reddit.com/r/Bass/'],
		['Tidal', 'https://listen.tidal.com'],
		['Arkham Horror', 'https://arkhamhorror.app/'],
		['Endstep', 'https://endstep.cc/'],
		// ~/investigacion
		['Consensus', 'https://consensus.app'],
		['UC Biblioteca', 'https://bibliotecas.uc.cl'],
		["Anna's Archive", 'https://annas-archive.gl/'],
		['Z-Library', 'https://z-lib.sk/'],
		['Sci-Hub', 'https://sci-hub.ru/'],
		// ~/personal
		['Gmail', 'https://mail.google.com'],
		['Google Drive', 'https://drive.google.com'],
		['Google Calendar', 'https://calendar.google.com'],
		['YouTube', 'https://youtube.com'],
		['Reddit', 'https://reddit.com'],
		// ~/utilidades
		['Claude', 'https://claude.ai'],
		['Gemini', 'https://gemini.google.com/app?hl=es'],
		['Google Docs', 'https://docs.google.com'],
	];

	shortcutsList = localShortcuts.map(([name, url]) => ({ name, url }));
}

export function updateSearchSuggestions(inputVal: string): void {
	const query = inputVal.toLowerCase().trim();
	const ghostElement = document.getElementById('search-ghost');
	const suggestionsElement = document.getElementById('search-suggestions');
	const inputElement = document.getElementById('search-input') as HTMLInputElement | null;

	if (!ghostElement || !suggestionsElement) return;

	const matchedPrefix = Object.keys(SEARCH_PREFIXES).find(prefix => inputVal.toLowerCase().startsWith(prefix));

	if (inputElement) {
		if (matchedPrefix) {
			inputElement.classList.add('has-prefix');
			inputElement.placeholder = `Search ${PREFIX_DESCRIPTIONS[matchedPrefix]}...`;
		} else {
			inputElement.classList.remove('has-prefix');
			applyDefaultPlaceholder(inputElement);
		}
	}

	// FEATURE NUEVA: Si hay un prefijo activo, transformamos el contenedor en un pop-up informativo verde
	if (matchedPrefix) {
		ghostElement.textContent = '';
		currentFilteredSuggestions = [];
		activeSuggestionIndex = -1;
		
		suggestionsElement.classList.add('prefix-mode');
		suggestionsElement.style.display = 'block';
		suggestionsElement.innerHTML = `<div class="prefix-indicator">Searching in <strong>${PREFIX_DESCRIPTIONS[matchedPrefix]}</strong>...</div>`;
		return;
	} else {
		suggestionsElement.classList.remove('prefix-mode');
	}

	if (!query) {
		ghostElement.textContent = '';
		suggestionsElement.style.display = 'none';
		currentFilteredSuggestions = [];
		activeSuggestionIndex = -1;
		return;
	}

	currentFilteredSuggestions = shortcutsList
		.filter(item => item.name.toLowerCase().includes(query))
		.slice(0, 5);

	if (currentFilteredSuggestions.length > 0) {
		suggestionsElement.style.display = 'block';
		suggestionsElement.innerHTML = '';

		currentFilteredSuggestions.forEach((item, index) => {
			const div = document.createElement('div');
			div.className = 'suggestion-item';
			if (index === activeSuggestionIndex) div.classList.add('active');

			const cleanerUrl = item.url.replace(/^https?:\/\/(www\.)?/, '');
			div.innerHTML = `<span>${item.name}</span><span class="suggestion-url">${cleanerUrl}</span>`;

			div.addEventListener('click', () => {
				window.location.href = item.url;
			});
			suggestionsElement.appendChild(div);
		});

		const topMatchName = currentFilteredSuggestions[0].name;
		if (topMatchName.toLowerCase().startsWith(query)) {
			const missingPart = topMatchName.substring(query.length);
			ghostElement.innerHTML = `${inputVal}<span>${missingPart}</span>`;
		} else {
			ghostElement.textContent = '';
		}
	} else {
		suggestionsElement.style.display = 'none';
		ghostElement.textContent = '';
		activeSuggestionIndex = -1;
	}
}

export function handleSearchKeyDown(event: KeyboardEvent, inputElement: HTMLInputElement): boolean {
	if (currentFilteredSuggestions.length === 0) return false;

	if (event.key === 'ArrowDown') {
		event.preventDefault();
		activeSuggestionIndex = (activeSuggestionIndex + 1) % currentFilteredSuggestions.length;
		updateSearchSuggestions(inputElement.value);
		return true;
	}

	if (event.key === 'ArrowUp') {
		event.preventDefault();
		activeSuggestionIndex = (activeSuggestionIndex - 1 + currentFilteredSuggestions.length) % currentFilteredSuggestions.length;
		updateSearchSuggestions(inputElement.value);
		return true;
	}

	return false;
}

export function handleSearch(query: string): void {
	const trimmedQuery = query.trim();
	if (!trimmedQuery) return;

	const lowerQuery = trimmedQuery.toLowerCase();

	const matchedPrefix = Object.keys(SEARCH_PREFIXES).find(p => lowerQuery.startsWith(p));
	if (matchedPrefix) {
		const searchQuery = trimmedQuery.substring(matchedPrefix.length);
		if (matchedPrefix === 's/') {
			window.location.href = `${getSavedSearchEngine()}${encodeURIComponent(searchQuery)}`;
		} else {
			window.location.href = `${SEARCH_PREFIXES[matchedPrefix]}${encodeURIComponent(searchQuery)}`;
		}
		return;
	}

	if (activeSuggestionIndex >= 0 && activeSuggestionIndex < currentFilteredSuggestions.length) {
		window.location.href = currentFilteredSuggestions[activeSuggestionIndex].url;
		return;
	}

	if (currentFilteredSuggestions.length > 0) {
		window.location.href = currentFilteredSuggestions[0].url;
		return;
	}

	window.location.href = `${getSavedSearchEngine()}${encodeURIComponent(trimmedQuery)}`;
}

document.addEventListener('click', (event: MouseEvent) => {
	const searchWrapper = document.querySelector('.search-wrapper');
	const suggestionsElement = document.getElementById('search-suggestions');
	
	if (searchWrapper && suggestionsElement && !searchWrapper.contains(event.target as Node)) {
		suggestionsElement.style.display = 'none';
		activeSuggestionIndex = -1;
	}
});
