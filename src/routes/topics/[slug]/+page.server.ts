import { readGuide } from '../_guides';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => readGuide(params.slug);
