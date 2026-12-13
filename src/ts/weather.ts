// Clima de Santiago vía API de MeteoChile (Dirección Meteorológica de Chile)
// Endpoint: getEmaResumenDiarioGeo (estación Quinta Normal, código 330020)
// El endpoint no envía cabeceras CORS, por lo que se intenta directo y luego vía proxy r.jina.ai

const STATION_CODE = 330020;
const METEOCHILE_URL = 'https://climatologia.meteochile.gob.cl/application/geoservicios/getEmaResumenDiarioGeo';
const PROXY_URL = 'https://r.jina.ai/' + encodeURIComponent(METEOCHILE_URL);
const REFRESH_MS = 30 * 60 * 1000;

interface StationProps {
	nombreEstacion: string;
	temperatura: string | number;
	humedad: string | number;
	presion: string | number;
	direccionDelViento: string | number;
	intensidadDelViento: string | number;
	temperaturaMaximaHoy: string | number;
	temperaturaMinimaHoy: string | number;
	aguaCaidaHoy: string | number;
	radiacionGlobalInst: string | number;
	fechaCreacion: string;
}

function num(v: string | number | undefined): number | null {
	if (v === undefined || v === null || v === '') return null;
	const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
	return isNaN(n) ? null : n;
}

function windDir(deg: string | number | undefined): string {
	const d = num(deg);
	if (d === null) return '';
	const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
	return dirs[Math.round(d / 45) % 8];
}

// Condición inferida de la estación: lluvia (agua caída hoy) → cubierto (radiación baja + humedad alta) →
// soleado (radiación alta de día) → noche (radiación ~0 de noche). Umbral de radiación ~250 W/m².
// Iconos SVG de línea (feather-style) para calzar con la estética del resto de la página.
function weatherIcon(props: StationProps): string {
	const w = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="weather-svg"';
	const lluvia = (num(props.aguaCaidaHoy) ?? 0) > 0;
	if (lluvia) return `<svg ${w}><path d="M16 13a4 4 0 0 0-7.9-1"></path><line x1="8" y1="19" x2="8" y2="21"></line><line x1="8" y1="13" x2="8" y2="15"></line><line x1="16" y1="19" x2="16" y2="21"></line><line x1="16" y1="13" x2="16" y2="15"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="12" y1="15" x2="12" y2="17"></line><path d="M20 15.31A5 5 0 0 0 18 7h-1.26a8 8 0 0 0-15.32 2A4.5 4.5 0 0 0 4 15"></path></svg>`;
	const rad = num(props.radiacionGlobalInst);
	const hum = num(props.humedad) ?? 0;
	if (rad === null) return `<svg ${w}><path d="M17.5 19a4.5 4.5 0 1 0 0-9h-1.8A7 7 0 1 0 4 14.9"></path></svg>`;
	if (rad >= 250) {
		if (hum >= 60) return `<svg ${w}><path d="M17.5 19a4.5 4.5 0 1 0-2-8.6A5.5 5.5 0 1 0 6 17"></path><path d="M12 3v1"></path><path d="M5 6l.7.7"></path><path d="M19 6l-.7.7"></path></svg>`;
		return `<svg ${w}><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
	}
	if (rad >= 60) return `<svg ${w}><path d="M17.5 19a4.5 4.5 0 1 0 0-9h-1.8A7 7 0 1 0 4 14.9"></path></svg>`;
	return hum >= 65
		? `<svg ${w}><path d="M17.5 19a4.5 4.5 0 1 0 0-9h-1.8A7 7 0 1 0 4 14.9"></path></svg>`
		: `<svg ${w}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
}

async function fetchWeather(): Promise<StationProps | null> {
	for (const url of [METEOCHILE_URL, PROXY_URL]) {
		try {
			let text = await (await fetch(url, { signal: AbortSignal.timeout(20000) })).text();
			// r.jina.ai envuelve el JSON en markdown; extraer desde el primer '{'
			const start = text.indexOf('{"type"');
			if (start > 0) text = text.slice(start);
			const data = JSON.parse(text);
			const props = data.features?.map((f: { properties: StationProps }) => f.properties)
				.find((p: { codigoNacional: number }) => p.codigoNacional === STATION_CODE);
			if (props) return props;
		} catch {
			// probar siguiente fuente
		}
	}
	return null;
}

function render(props: StationProps | null): void {
	const el = document.getElementById('weather-box');
	if (!el) return;
	if (!props) {
		el.innerHTML = '<div class="weather-error">Clima no disponible (MeteoChile)</div>';
		return;
	}
	const t = num(props.temperatura);
	const max = num(props.temperaturaMaximaHoy);
	const min = num(props.temperaturaMinimaHoy);
	const hum = num(props.humedad);
	const viento = num(props.intensidadDelViento);
	const parts: string[] = [];
	if (hum !== null) parts.push(`${Math.round(hum)}% hum`);
	if (viento !== null) parts.push(`${Math.round(viento * 1.852)} km/h ${windDir(props.direccionDelViento)}`.trim());
	const maxmin = [
		max !== null ? `↑${Math.round(max)}°` : null,
		min !== null ? `↓${Math.round(min)}°` : null
	].filter(Boolean).join(' ');

	el.innerHTML = `
		<div class="weather-main">
			<span class="weather-icon">${weatherIcon(props)}</span>
			<span class="weather-temp">${t !== null ? Math.round(t) : '--'}°C</span>
			<div class="weather-detail">
				<span class="weather-place">Santiago <span class="weather-src">· MeteoChile</span></span>
				<span class="weather-sub">${parts.join(' · ')}${maxmin ? ' · ' + maxmin : ''}</span>
			</div>
		</div>`;
}

const CACHE_KEY = 'startpage_weather_cache_v1';

function readCache(): { props: StationProps; ts: number } | null {
	try {
		const raw = localStorage.getItem(CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (!parsed?.props) return null;
		return parsed;
	} catch {
		return null;
	}
}

function writeCache(props: StationProps): void {
	localStorage.setItem(CACHE_KEY, JSON.stringify({ props, ts: Date.now() }));
}

export async function initWeather(): Promise<void> {
	const el = document.getElementById('weather-box');
	const cached = readCache();
	if (el && !cached) {
		el.innerHTML = '<div class="weather-error">Cargando clima…</div>';
	}
	if (cached) render(cached.props); // instantáneo con datos previos
	const fresh = await fetchWeather();
	if (fresh) writeCache(fresh);
	render(fresh ?? cached?.props ?? null);
	setInterval(async () => {
		const props = await fetchWeather();
		if (props) writeCache(props);
		render(props);
	}, REFRESH_MS);
}
