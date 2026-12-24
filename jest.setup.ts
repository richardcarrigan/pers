import { TextEncoder } from 'util';

global.TextEncoder = TextEncoder as typeof global.TextEncoder;
