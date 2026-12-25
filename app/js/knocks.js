// Works out the sounds of the dice away from the page: done there, a tap on + or - would wait for them.
import { shape } from './clatter.js';

onmessage = ({ data: { what, rate } }) => {
  const data = shape(what, rate);
  postMessage({ what, data }, [data.buffer]);
};
