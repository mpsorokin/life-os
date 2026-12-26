import { recordDemo } from './demo/run.ts';

const args = process.argv.slice(2);
const headed = args.includes('--headed');
const sceneFlag = args.indexOf('--scene');
const scene = sceneFlag >= 0 ? args[sceneFlag + 1] : undefined;
if (sceneFlag >= 0 && !scene) {
  console.error('Pass a scene id after --scene');
  process.exit(1);
}

try {
  const files = await recordDemo({ scene, headed });
  for (const file of files) console.log(file);
  if (!scene) console.log('flows/recordings/demo.mp4');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
