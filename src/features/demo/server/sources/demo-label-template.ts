import 'server-only';
import { toSVG } from 'bwip-js/node';

type BarcodeKind = 'code128' | 'code39' | 'datamatrix' | 'azteccode';

type LabelLayout = 'inpost' | 'dpd' | 'dhl';

type LabelBarcode = { kind: BarcodeKind; value: string };

type CaptionedBarcode = { barcode: LabelBarcode; caption: string };

type LabelParty = { title: string; lines: string[] };

type LabelSpec = {
	carrierName: string;
	layout: LabelLayout;
	mainCode: CaptionedBarcode | null;
	routingCode: CaptionedBarcode | null;
	matrixCode: LabelBarcode | null;
	sender: LabelParty;
	receiver: LabelParty;
	reference: string | null;
	note: string | null;
	orderId: number;
	scenario: string;
};

type AspectRatioMode = 'none' | 'meet';

type SvgOptions = { aspect: AspectRatioMode; isRotated?: boolean };

type LayoutRenderer = (label: LabelSpec) => string;

type RendererByLayout = Record<LabelLayout, LayoutRenderer>;

const LINEAR_BAR_HEIGHT_MILLIMETERS = 12;
const BARCODE_SCALE = 2;
const SERIAL_TAIL_LENGTH = 4;
const PARCEL_DIMENSIONS = '8.00 cm x 24.00 cm x 38.00 cm';
const PARCEL_WEIGHT = '1.00 kg';
const INPOST_AREA_CODE = 'D01';
const INPOST_DESTINATION_CODE = 'DEM';
const DPD_ROUTE_TEXT = 'KA-DEMO';

const pageStyles = `
@page { size: 105mm 148mm; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111; background: #d4d4d8; }
.intro { max-width: 190mm; margin: 6mm auto 0; padding: 0 6mm; font-size: 4mm; line-height: 1.5; }
.sheet { display: grid; grid-template-columns: repeat(auto-fill, minmax(160mm, 1fr)); gap: 8mm; padding: 8mm; justify-items: center; }
.card { break-after: page; }
.label { position: relative; width: 105mm; height: 148mm; overflow: hidden; background: #fff; border: 0.4mm solid #111; border-radius: 2mm; zoom: 1.5; }
.label > * { position: absolute; margin: 0; }
.banner { left: 0; right: 0; height: 6.5mm; background: #111; color: #fff; font-size: 3.8mm; font-weight: 700; text-align: center; line-height: 6.5mm; }
.rule { background: #111; }
.svg-box { background: #fff; }
.svg-box svg { display: block; width: 100%; height: 100%; }
.missing { border: 0.5mm dashed #888; background: repeating-linear-gradient(135deg, #fff 0 2mm, #eee 2mm 4mm); }
.line { margin: 0; line-height: 1.3; }
.small { font-size: 2.8mm; color: #444; }

.ip-cell { top: 0; height: 23mm; border-right: 0.4mm solid #111; padding: 1.2mm; }
.ip-cell-area { left: 0; width: 31mm; }
.ip-cell-carrier { left: 31mm; width: 42mm; display: flex; align-items: center; justify-content: center; font-size: 6.5mm; font-weight: 700; }
.ip-cell-destination { left: 73mm; width: 32mm; border-right: 0; }
.ip-big { position: absolute; left: 3mm; bottom: 2.5mm; font-size: 9mm; line-height: 1; }
.ip-big small { font-size: 4.5mm; }
.ip-banner { top: 23mm; border-top: 0.4mm solid #111; }
.ip-code { left: 15mm; top: 33mm; width: 25mm; height: 79mm; padding: 0 0 0 0; }
.ip-serial { left: 8mm; top: 33mm; height: 79mm; writing-mode: vertical-rl; font-size: 3.4mm; letter-spacing: 0.3mm; white-space: nowrap; }
.ip-serial b { font-size: 6mm; letter-spacing: 0; }
.ip-party { left: 45mm; width: 48mm; }
.ip-party-sender { top: 33mm; }
.ip-party-receiver { top: 56mm; }
.ip-party-receiver .line:first-child { font-size: 5mm; }
.ip-side { left: 94mm; width: 7mm; border-left: 0.3mm solid #111; padding-left: 1mm; writing-mode: vertical-rl; font-size: 3.4mm; }
.ip-side-sender { top: 33mm; height: 17mm; }
.ip-side-receiver { top: 56mm; height: 26mm; }
.ip-matrix { left: 59mm; top: 91mm; width: 22mm; height: 22mm; padding: 1mm; }
.ip-dims { left: 0; right: 0; top: 117.5mm; height: 4.6mm; border-top: 0.4mm solid #111; border-bottom: 0.4mm solid #111; }
.ip-dims span { position: absolute; top: 0; height: 3.8mm; font-size: 3.4mm; line-height: 3.8mm; text-align: center; }
.ip-dims-size { left: 28mm; width: 63mm; border-left: 0.3mm solid #111; border-right: 0.3mm solid #111; }
.ip-dims-weight { left: 91mm; width: 14mm; }
.ip-note-title { left: 4mm; top: 123.5mm; }
.ip-note { left: 4mm; top: 128mm; width: 97mm; font-size: 3.2mm; font-weight: 700; white-space: nowrap; }

.dpd-banner { top: 0; }
.dpd-recipient { left: 4mm; top: 10mm; width: 58mm; height: 29mm; border: 0.3mm solid #111; padding: 1.5mm; }
.dpd-recipient .line { font-size: 3.6mm; font-weight: 700; }
.dpd-recipient .line-city { font-size: 5.4mm; margin-top: 1mm; }
.dpd-carrier { left: 64mm; top: 9.5mm; font-size: 6.5mm; font-weight: 700; }
.dpd-sender { left: 64mm; top: 19mm; width: 37mm; height: 20mm; border: 0.3mm solid #111; padding: 1.2mm; }
.dpd-sender .line { font-size: 3.3mm; font-weight: 700; }
.dpd-reference { left: 4mm; top: 40mm; width: 40mm; height: 14mm; border: 0.3mm solid #111; padding: 1.5mm; font-size: 3.3mm; font-weight: 700; }
.dpd-delivery { left: 44mm; top: 40mm; width: 18mm; height: 14mm; border: 0.3mm solid #111; padding: 1.5mm; font-size: 3mm; }
.dpd-matrix { left: 66mm; top: 42mm; width: 33mm; height: 33mm; padding: 1mm; }
.dpd-track { left: 4mm; top: 78mm; font-size: 9.5mm; font-weight: 700; letter-spacing: 0.3mm; }
.dpd-route { left: 4mm; top: 90mm; font-size: 11mm; }
.dpd-code { left: 6mm; top: 106mm; width: 93mm; height: 24mm; }
.dpd-caption { left: 6mm; top: 131mm; width: 93mm; text-align: center; font-size: 3.8mm; font-weight: 700; letter-spacing: 0.4mm; }
.dpd-rule { left: 0; right: 0; top: 76mm; height: 0.4mm; }

.dhl-banner { top: 0; }
.dhl-title { left: 4mm; top: 9mm; font-size: 4.4mm; font-weight: 700; }
.dhl-carrier { left: 4mm; top: 17mm; font-size: 6mm; font-weight: 700; }
.dhl-serial { left: 4mm; top: 26mm; width: 97mm; font-size: 4mm; font-weight: 700; white-space: nowrap; }
.dhl-return { left: 72mm; top: 8.5mm; width: 29mm; height: 8mm; border: 0.3mm solid #111; text-align: center; font-size: 5.4mm; font-weight: 700; line-height: 7.4mm; }
.dhl-routing { left: 4mm; top: 33mm; width: 97mm; height: 21mm; }
.dhl-routing-caption { left: 4mm; top: 54.5mm; width: 97mm; text-align: center; font-size: 3.4mm; letter-spacing: 0.3mm; }
.dhl-code { left: 4mm; top: 62mm; width: 97mm; height: 22mm; }
.dhl-code-caption { left: 4mm; top: 85mm; width: 97mm; text-align: center; font-size: 3.8mm; font-weight: 700; letter-spacing: 0.4mm; }
.dhl-rule { left: 0; right: 0; top: 93mm; height: 0.4mm; }
.dhl-party { top: 96mm; height: 40mm; border: 0.3mm solid #111; padding: 1.5mm; }
.dhl-party-receiver { left: 4mm; width: 48mm; }
.dhl-party-sender { left: 53mm; width: 48mm; }
.dhl-party .line { font-size: 3.7mm; font-weight: 700; }
.dhl-party .small { margin-bottom: 1mm; }

.caption { margin: 2mm 0 0; font-size: 3.4mm; color: #333; text-align: center; max-width: 160mm; }
.legend { max-width: 190mm; margin: 0 auto; padding: 6mm; font-size: 3.4mm; }
.legend h2 { margin: 0 0 3mm; font-size: 5mm; }
.legend table { width: 100%; border-collapse: collapse; }
.legend th, .legend td { padding: 1mm 1.5mm; text-align: left; border-bottom: 0.2mm solid #999; vertical-align: top; }
@media print {
	body { background: #fff; }
	.intro, .caption { display: none; }
	.sheet { display: block; padding: 0; }
	.label { zoom: 1; }
	.legend { padding: 4mm; font-size: 2.6mm; }
}
`;

const rendererByLayout: RendererByLayout = {
	inpost: renderInpostLabel,
	dpd: renderDpdLabel,
	dhl: renderDhlLabel,
};

/**
 * Składa samodzielną stronę HTML z etykietami A6 (kody jako inline SVG, bez zewnętrznych zasobów).
 * Na ekranie etykiety są powiększone i ułożone w siatkę, a przy druku każda trafia na osobną stronę A6.
 * Podpisy pod etykietami są tylko na ekranie, a legenda z numerami zamówień jest też na ostatniej stronie wydruku.
 *
 * @remarks Układ zależy od `layout`: `inpost` (pionowy kod, ramki, DataMatrix i pole uwag), `dpd` (ramki adresowe,
 * kod Aztec, kod pełnej szerokości na dole) albo `dhl` (kod trasy i kod paczki jeden pod drugim).
 */
function renderLabelsPage(labels: LabelSpec[]): string {
	return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Etykiety demo Linkera</title>
<style>${pageStyles}</style>
</head>
<body>
<p class="intro">Etykiety zwrotów do testu skanera. Wszystkie dane są fikcyjne i pochodzą z atrapy BaseLinkera. Zaloguj się na telefonie kontem demo, otwórz Zwroty → Skanuj i skieruj aparat na etykietę na tym ekranie. Możesz też wydrukować stronę (każda etykieta trafia na osobną stronę A6).</p>
<main class="sheet">
${labels.map((label, index) => renderCard(label, index, labels.length)).join('\n')}
</main>
${renderLegend(labels)}
</body>
</html>
`;
}

function renderCard(label: LabelSpec, index: number, total: number): string {
	return `<article class="card">
<div class="label">
${rendererByLayout[label.layout](label)}
</div>
<p class="caption">Etykieta ${index + 1}/${total}, zamówienie ${label.orderId}: ${escapeHtml(label.scenario)}</p>
</article>`;
}

function renderInpostLabel(label: LabelSpec): string {
	const { mainCode, matrixCode, note } = label;

	return `<div class="ip-cell ip-cell-area"><span class="small">Rejon kurierski:</span><span class="ip-big">${INPOST_AREA_CODE}</span></div>
<div class="ip-cell ip-cell-carrier">${escapeHtml(label.carrierName)}</div>
<div class="ip-cell ip-cell-destination"><span class="small">Destynacja:</span><span class="ip-big"><small>PL/</small>${INPOST_DESTINATION_CODE}</span></div>
<div class="banner ip-banner">DEMO — dane fikcyjne</div>
${mainCode ? `<div class="svg-box ip-code">${renderSvg(mainCode.barcode, { aspect: 'none', isRotated: true })}</div><div class="ip-serial">${renderSerial(mainCode.caption)}</div>` : '<div class="missing ip-code"></div>'}
<div class="ip-party ip-party-sender">${renderLines(label.sender.lines)}</div>
<div class="ip-side ip-side-sender">Nadawca:</div>
<div class="ip-party ip-party-receiver">${renderLines(label.receiver.lines)}</div>
<div class="ip-side ip-side-receiver">Odbiorca:</div>
${matrixCode ? `<div class="svg-box ip-matrix">${renderSvg(matrixCode, { aspect: 'meet' })}</div>` : ''}
<div class="ip-dims"><span class="ip-dims-size">${PARCEL_DIMENSIONS}</span><span class="ip-dims-weight">${PARCEL_WEIGHT}</span></div>
<div class="ip-note-title small">Uwagi nadawcy:</div>
${note ? `<div class="ip-note">${escapeHtml(note)}</div>` : ''}`;
}

function renderDpdLabel(label: LabelSpec): string {
	const { mainCode, matrixCode, reference } = label;
	const [name, street, city, phone] = label.receiver.lines;

	return `<div class="banner dpd-banner">DEMO — dane fikcyjne</div>
<div class="dpd-recipient"><p class="line">${escapeHtml(name)}</p><p class="line">${escapeHtml(phone)}</p><p class="line">${escapeHtml(street)}</p><p class="line line-city">${escapeHtml(city)}</p></div>
<div class="dpd-carrier">${escapeHtml(label.carrierName)}</div>
<div class="dpd-sender"><p class="line small">Sender:</p>${renderLines(label.sender.lines)}</div>
<div class="dpd-reference">${reference ? escapeHtml(reference) : ''}</div>
<div class="dpd-delivery">Delivery<br>1/1<br>${PARCEL_WEIGHT}</div>
${matrixCode ? `<div class="svg-box dpd-matrix">${renderSvg(matrixCode, { aspect: 'meet' })}</div>` : ''}
<div class="rule dpd-rule"></div>
${mainCode ? `<div class="dpd-track">${escapeHtml(mainCode.caption)}</div>` : ''}
<div class="dpd-route">${DPD_ROUTE_TEXT}</div>
${mainCode ? `<div class="svg-box dpd-code">${renderSvg(mainCode.barcode, { aspect: 'none' })}</div>` : '<div class="missing dpd-code"></div>'}`;
}

function renderDhlLabel(label: LabelSpec): string {
	const { mainCode, routingCode } = label;

	return `<div class="banner dhl-banner">DEMO — dane fikcyjne</div>
<div class="dhl-title">PRZESYŁKA KRAJOWA</div>
<div class="dhl-carrier">${escapeHtml(label.carrierName)}</div>
${mainCode ? `<div class="dhl-serial">Nr przesyłki: ${escapeHtml(mainCode.caption)}</div>` : ''}
<div class="dhl-return">ZWROT</div>
${routingCode ? `<div class="svg-box dhl-routing">${renderSvg(routingCode.barcode, { aspect: 'none' })}</div><div class="dhl-routing-caption">${escapeHtml(routingCode.caption)}</div>` : ''}
${mainCode ? `<div class="svg-box dhl-code">${renderSvg(mainCode.barcode, { aspect: 'none' })}</div><div class="dhl-code-caption">${escapeHtml(mainCode.caption)}</div>` : ''}
<div class="rule dhl-rule"></div>
<div class="dhl-party dhl-party-receiver"><p class="line small">Odbiorca:</p>${renderLines(label.receiver.lines)}</div>
<div class="dhl-party dhl-party-sender"><p class="line small">Nadawca:</p>${renderLines(label.sender.lines)}</div>`;
}

function renderLines(lines: string[]): string {
	return lines
		.map((line) => `<p class="line">${escapeHtml(line)}</p>`)
		.join('');
}

function renderSerial(caption: string): string {
	const head = caption.slice(0, -SERIAL_TAIL_LENGTH);
	const tail = caption.slice(-SERIAL_TAIL_LENGTH);

	return `${escapeHtml(head)}<b>${escapeHtml(tail)}</b>`;
}

function renderSvg(
	{ kind, value }: LabelBarcode,
	{ aspect, isRotated = false }: SvgOptions,
): string {
	const isLinear = kind === 'code128' || kind === 'code39';
	const svg = toSVG({
		bcid: kind,
		text: value,
		scale: BARCODE_SCALE,
		...(isLinear ? { height: LINEAR_BAR_HEIGHT_MILLIMETERS } : {}),
		...(isLinear && isRotated ? { rotate: 'R' as const } : {}),
	});

	return svg.replace('<svg ', `<svg preserveAspectRatio="${aspect}" `);
}

function renderLegend(labels: LabelSpec[]): string {
	const rows = labels
		.map(
			({ orderId, carrierName, scenario }, index) =>
				`<tr><td>${index + 1}</td><td>${orderId}</td><td>${escapeHtml(carrierName)}</td><td>${escapeHtml(scenario)}</td></tr>`,
		)
		.join('\n');

	return `<section class="legend">
<h2>Legenda etykiet</h2>
<table>
<thead><tr><th>Nr</th><th>Zamówienie</th><th>Przewoźnik</th><th>Co pokazuje</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</section>`;
}

function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

export {
	type BarcodeKind,
	type CaptionedBarcode,
	type LabelBarcode,
	type LabelLayout,
	type LabelParty,
	type LabelSpec,
	renderLabelsPage,
};
