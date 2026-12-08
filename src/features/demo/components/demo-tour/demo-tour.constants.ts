import type { DriveStep } from 'driver.js';

const DEMO_TOUR_STORAGE_KEY = 'linker-demo-tour-completed';
const DEMO_TOUR_PATHNAME = '/returns';
const DESKTOP_MEDIA_QUERY = '(min-width: 768px) and (pointer: fine)';

const DEMO_TOUR_STEPS: DriveStep[] = [
	{
		popover: {
			title: 'Witaj w demo Linkera',
			description:
				'Linker łączy zamówienia z BaseLinkera z przyjmowaniem zwrotów w magazynie: skanujesz etykietę paczki, a aplikacja sama znajduje zamówienie. Dane są fikcyjne, a baza resetuje się co noc.',
		},
	},
	{
		element: '[data-tour="demo-labels"]',
		popover: {
			title: 'Etykiety testowe',
			description:
				'Otwórz je na tym komputerze albo wydrukuj. To fikcyjne etykiety przewoźników pasujące do zamówień w demo.',
			side: 'right',
		},
	},
	{
		element: 'a[href="/returns/scan"]',
		popover: {
			title: 'Skanowanie',
			description:
				'Najlepiej użyć dwóch urządzeń: zaloguj się tym samym kontem na telefonie, naciśnij „Skanuj” i skieruj aparat na etykietę z ekranu komputera. Bez telefonu wybierz w skanerze „Wpisz” i przepisz numer z etykiety.',
			side: 'bottom',
		},
	},
	{
		element: '[data-tour="returns-summary"]',
		popover: {
			title: 'Podsumowanie dnia',
			description:
				'Zwroty przyjęte w wybranym dniu. Kilka przykładowych zwrotów jest już w bazie.',
			side: 'bottom',
		},
	},
	{
		element: '[data-tour="returns-table"]',
		popover: {
			title: 'Lista zwrotów',
			description:
				'Tu pojawi się zeskanowany zwrot; kliknij wiersz, żeby zobaczyć szczegóły. Komunikat „Zwrot już przyjęty” oznacza, że ktoś dziś testował tę etykietę przed Tobą: tak działa wykrywanie duplikatów.',
			side: 'top',
		},
	},
];

export {
	DEMO_TOUR_PATHNAME,
	DEMO_TOUR_STEPS,
	DEMO_TOUR_STORAGE_KEY,
	DESKTOP_MEDIA_QUERY,
};
