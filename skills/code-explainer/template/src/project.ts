import {makeProject} from '@canvas-commons/core';

import example from './scenes/example?scene';

export default makeProject({
  scenes: [example],
  // Background, size and fps can also be changed in the editor's settings.
});
