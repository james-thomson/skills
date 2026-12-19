/**
 * Example explainer: "Why does saving the same message twice create two rows?"
 *
 * A made-up bug and fix, written to show every kit component in use.
 * Copy this file as a starting point for a real explainer.
 */
import {makeScene2D} from '@canvas-commons/2d';
import {all, createRef, sequence, waitFor} from '@canvas-commons/core';
import {
  CallStack,
  Caption,
  CodePanel,
  colors,
  Message,
  Pointer,
  narrator,
  ServiceBox,
  StateCard,
  timing,
} from '../kit';
import lines from '../narration/example.json';

// Narration lines live in src/narration/example.json; `npm run voice` turns them into audio.
const line = narrator('example', lines);

const before = `\
@Transactional
public Message save(Message msg) {
    validate(msg);
    MessageRow row = mapper.toRow(msg);
    repository.insert(row);
    return mapper.toMessage(row);
}`;

const after = `\
@Transactional
public Message save(Message msg) {
    validate(msg);
    MessageRow row = mapper.toRow(msg);
    // same id → update the existing row
    repository.upsert(row);
    return mapper.toMessage(row);
}`;

export default makeScene2D(function* (view) {
  view.fill(colors.background);

  const code = createRef<CodePanel>();
  const editor = createRef<ServiceBox>();
  const controller = createRef<ServiceBox>();
  const service = createRef<ServiceBox>();
  const repo = createRef<ServiceBox>();
  const stack = createRef<CallStack>();
  const rows = createRef<StateCard>();
  const caption = createRef<Caption>();
  const pointer = createRef<Pointer>();

  view.add(
    <>
      <CodePanel ref={code} file="MessageService.java" code={before} startLine={41} x={-480} y={-40} opacity={0} />
      <ServiceBox ref={editor} kind="React component" title="MessageEditor" width={420} x={240} y={-360} opacity={0} />
      <ServiceBox ref={controller} kind="@RestController" title="MessageController" width={420} x={240} y={-140} opacity={0} />
      <ServiceBox ref={service} kind="@Service" title="MessageService" width={420} x={240} y={80} opacity={0} />
      <ServiceBox ref={repo} kind="@Repository" title="MessageRepository" members={['insert(row)']} width={420} x={240} y={320} opacity={0} />
      <CallStack ref={stack} x={710} y={-170} height={380} opacity={0} />
      <StateCard ref={rows} label="rows in messages table" value={0} x={710} y={260} opacity={0} />
      <Caption ref={caption} opacity={0} />
    </>,
  );

  // ── 1. The question ────────────────────────────────────────────────
  yield* caption().say(line('intro'));
  yield* sequence(
    0.12,
    code().opacity(1, timing.normal),
    ...[editor, controller, service, repo].map(b => b().opacity(1, timing.normal)),
    stack().opacity(1, timing.normal),
    rows().opacity(1, timing.normal),
  );
  yield* waitFor(timing.beat);

  // ── 2. Follow one save through the code ─────────────────────────────
  const msg = createRef<Message>();
  view.add(<Message ref={msg} label="save(msg)" payload={{id: 42, name: 'Login'}} opacity={0} />);
  msg().placeAt(editor(), 'left');

  yield* caption().say(line('follow'));
  yield* all(msg().appear(), editor().activate());
  yield* msg().open();
  yield* waitFor(timing.beat);
  yield* msg().close();

  yield* all(editor().deactivate(), msg().travel(editor(), controller()), controller().activate());
  yield* stack().push('MessageController.save(dto)');

  yield* all(controller().deactivate(), msg().travel(controller(), service()), service().activate());
  yield* all(stack().push('MessageService.save(msg)', 'MessageService.java:42'), code().highlightLines(42, 44));
  yield* waitFor(timing.beat * 0.6);

  yield* caption().say(line('insert'));
  yield* all(service().deactivate(), msg().travel(service(), repo()), repo().activate(), code().highlightLines(45));

  view.add(
    <Pointer
      ref={pointer}
      from={() => code().lineAnchor(45, view)}
      to={() => repo().edge('left', view, 12)}
    />,
  );
  yield* all(pointer().reveal(), repo().highlightMember('insert', colors.focus), stack().push('MessageRepository.insert(row)'));
  yield* rows().set(1);
  yield* waitFor(timing.beat);

  // Unwind
  yield* sequence(0.15, stack().pop(), stack().pop(), stack().pop());
  yield* all(msg().disappear(), msg().clearTrails(), repo().deactivate(), pointer().hide(), rows().calm());

  // ── 3. Save again ──────────────────────────────────────────────────
  yield* caption().say(line('again'));
  msg().placeAt(editor(), 'left');
  yield* msg().appear();
  yield* msg().travel(editor(), controller(), {duration: timing.normal, trail: false});
  yield* msg().travel(controller(), service(), {duration: timing.normal, trail: false});
  yield* msg().travel(service(), repo(), {duration: timing.normal, trail: false});
  yield* all(repo().pulse(colors.removed), rows().set(2, colors.removed));
  yield* caption().say(line('duplicate'));
  yield* waitFor(timing.beat * 1.5);
  yield* msg().disappear();

  // ── 4. The change ──────────────────────────────────────────────────
  yield* caption().say(line('fix'));
  yield* code().changeTo(after);
  yield* repo().renameMember('insert', 'upsert(row)');
  yield* waitFor(timing.beat);

  // ── 5. Same example, new flow ──────────────────────────────────────
  yield* all(rows().set(0, colors.muted), code().clearMarks(), code().highlightLines(46));
  yield* rows().calm();
  yield* caption().say(line('replay'));
  msg().placeAt(editor(), 'left');
  yield* msg().appear();
  for (let run = 0; run < 2; run++) {
    yield* msg().travel(editor(), controller(), {duration: timing.normal, trail: false});
    yield* msg().travel(controller(), service(), {duration: timing.normal, trail: false});
    yield* msg().travel(service(), repo(), {duration: timing.normal, trail: false});
    yield* all(repo().pulse(colors.added), rows().set(1, run === 0 ? colors.focus : colors.added));
    if (run === 0) {
      yield* msg().disappear(timing.quick);
      msg().placeAt(editor(), 'left');
      yield* msg().appear(timing.quick);
    }
  }
  yield* caption().say(line('result'));
  yield* caption().finish(timing.beat);
});
