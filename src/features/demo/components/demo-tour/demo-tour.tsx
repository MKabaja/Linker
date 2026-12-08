'use client';

import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './demo-tour.css';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import {
	DEMO_TOUR_PATHNAME,
	DEMO_TOUR_STEPS,
	DEMO_TOUR_STORAGE_KEY,
	DESKTOP_MEDIA_QUERY,
} from './demo-tour.constants';

export function DemoTour() {
	const pathname = usePathname();

	useEffect(() => {
		if (pathname !== DEMO_TOUR_PATHNAME || !shouldShowTour()) {
			return;
		}

		const tour = driver({
			steps: DEMO_TOUR_STEPS,
			popoverClass: 'demo-tour',
			showProgress: true,
			progressText: '{{current}}/{{total}}',
			nextBtnText: 'Dalej',
			prevBtnText: 'Wstecz',
			doneBtnText: 'Zakończ',
			closeBtnLabel: 'Zamknij samouczek',
			overlayClickBehavior: 'none',
			stageRadius: 8,
			onDestroyStarted: () => {
				localStorage.setItem(DEMO_TOUR_STORAGE_KEY, 'true');
				tour.destroy();
			},
		});

		tour.drive();

		return () => tour.destroy();
	}, [pathname]);

	return null;
}

function shouldShowTour(): boolean {
	return (
		window.matchMedia(DESKTOP_MEDIA_QUERY).matches &&
		localStorage.getItem(DEMO_TOUR_STORAGE_KEY) === null
	);
}
