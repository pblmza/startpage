// Alternar entre dos imágenes del sidebar con un clic en la imagen.
// La elección persiste en localStorage ('startpage_img_v1': '1' | '2').

const IMG_KEY = 'startpage_img_v1';
import img1 from '../assets/images/img1.webp';
import img2 from '../assets/images/img2.webp';

const IMAGES = {
	'1': { src: img1, alt: 'Ghost in the Shell' },
	'2': { src: img2, alt: 'Elf Sanctuary' }
} as const;

type ImgId = keyof typeof IMAGES;
const ORDER: ImgId[] = ['1', '2'];

export function getActiveImage(): ImgId {
	const v = localStorage.getItem(IMG_KEY) as ImgId | null;
	return v && v in IMAGES ? v : '1';
}

function applyImage(n: ImgId): void {
	const img = document.querySelector<HTMLImageElement>('.display-image');
	if (!img) return;
	const entry = IMAGES[n];
	img.src = entry.src;
	img.alt = entry.alt;
}

export function initImageSwitcher(): void {
	applyImage(getActiveImage());
	const frame = document.querySelector('.image-frame');
	if (!frame) return;
	frame.addEventListener('click', () => {
		const n = ORDER[(ORDER.indexOf(getActiveImage()) + 1) % ORDER.length];
		localStorage.setItem(IMG_KEY, n);
		applyImage(n);
	});
}