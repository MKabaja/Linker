import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { isDemoMode } from '@/features/auth/server/sources/demo.config';
import { renderDemoLabelsPage } from '@/features/demo/server/services/demo-labels.service';

export async function GET() {
	await connection();

	if (!isDemoMode()) {
		notFound();
	}

	return new Response(renderDemoLabelsPage(new Date()), {
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Cache-Control': 'no-store',
		},
	});
}
