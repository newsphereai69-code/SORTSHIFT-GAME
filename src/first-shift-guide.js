export function setupFirstShiftGuide(scene, pickTool) {
  const guide = document.querySelector('#first-shift-guide');
  const message = guide.querySelector('p');
  const action = guide.querySelector('#guide-action');
  const dismiss = guide.querySelector('#guide-dismiss');
  let dismissed = false;

  dismiss.onclick = () => {
    dismissed = true;
    guide.hidden = true;
    scene.querySelector('.guide-target')?.classList.remove('guide-target');
    document.querySelector('#play').focus();
  };

  return function update(shift, alreadyCompleted) {
    scene.querySelector('.guide-target')?.classList.remove('guide-target');
    guide.hidden = dismissed || alreadyCompleted || shift.level.id !== 'level_01' || ['won','lost'].includes(shift.state);
    if (guide.hidden) return;

    let text, target, tool;
    const sorter = shift.engine.sorters.get('2,1');
    if (shift.state !== 'planning') {
      text = 'Follow the parcels. Watch both dock counters. Pause to inspect a blockage.';
    } else if (!sorter || sorter.forwardDirection !== 1 || sorter.divertDirection !== 2) {
      text = 'Put an east-facing sorter on the highlighted tile beside the intake. Red cylinders turn south. Brown crates go straight.';
      target = [2,1];
      tool = 'sorter';
    } else if (shift.engine.conveyors.get('3,1')?.direction !== 1) {
      text = 'Place an east-facing conveyor on the highlighted tile. Its arrow tells cargo where to go next.';
      target = [3,1];
      tool = 'belt';
    } else if (shift.engine.conveyors.get('2,2')?.direction !== 2) {
      text = 'Turn a conveyor south with Rotate or R, then place it below the sorter for red cylinders.';
      target = [2,2];
      tool = 'belt';
    } else {
      text = 'Extend both routes to the matching docks. Clock in to test your line. A successful shift earns stars and Factory Bucks.';
    }
    if (message.textContent !== text) message.textContent = text;
    action.hidden = !tool;
    action.textContent = tool === 'sorter' ? 'Select sorter' : 'Select conveyor';
    action.onclick = () => {
      pickTool(tool);
      const tile = scene.querySelector('.guide-target');
      if (tile) {
        scene.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');
        tile.setAttribute('tabindex','0');
        tile.focus();
      }
    };
    if (target) scene.querySelector(`[data-x="${target[0]}"][data-y="${target[1]}"]`)?.classList.add('guide-target');
  };
}
