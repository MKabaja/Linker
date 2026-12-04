import { cva } from 'class-variance-authority';

export const carrierBadgeVariants = cva(
	'rounded-md px-1.5 py-0.5 text-xs font-bold whitespace-nowrap',
	{
		variants: {
			carrier: {
				inpost: 'bg-[#ffcd00] text-black',
				'inpost-zwrot': 'bg-[#ffcd00] text-black',
				dpd: 'bg-[#dc0032] text-white',
				dhl: 'bg-[#ffcc00] text-[#d40511]',
				'poczta-polska': 'bg-[#e30613] text-white',
				'dhl-lub-gls': 'bg-white/20 text-main',
				gls: 'bg-[#061ab1] text-[#ffd100]',
				orlen: 'bg-[#e4002b] text-white',
				'allegro-one': 'bg-[#ff5a00] text-black',
			},
		},
	},
);
