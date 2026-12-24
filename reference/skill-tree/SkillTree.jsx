import { createContext, memo, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, Handle, Position,
  BaseEdge, EdgeLabelRenderer, getBezierPath, applyNodeChanges, useReactFlow, useNodesInitialized,
} from "@xyflow/react";
import { demoTrees } from "./skills.js";
import { ICONS } from "./icons.js";
import {
  NODE, STATUS_TEXT, accentOf, countDone, descendantsOf, freeSpot, getStatus, isLearned, layoutTree, normalize, plain, uid,
} from "./model.js";
import "./SkillTree.css";

const UI_ICONS = ["check", "lock", "x", "pencil", "trash-2", "plus", "layout-grid", "rotate-ccw"];
const PICKABLE = Object.keys(ICONS).filter((n) => !UI_ICONS.includes(n));
const DEMO_ICONS = new Map(demoTrees.flatMap((t) => t.skills.map((s) => [s.id, s.icon])));
const iconOf = (skill) => (Object.hasOwn(ICONS, skill.icon ?? "") ? skill.icon : DEMO_ICONS.get(skill.id) ?? "sparkles");

function Icon({ name }) {
  return <svg className="st-icon" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;
}

/* ───────────── Карточка на холсте ───────────── */

const SkillNode = memo(function SkillNode({ data, selected }) {
  const { skill, status, fresh } = data;
  const made = countDone(skill);
  const total = skill.steps.length;
  return (
    <div className="sk" data-status={status} data-selected={selected} data-fresh={fresh}>
      <Handle type="target" position={Position.Top} />
      <div className="sk-body">
        <span className="sk-icon"><Icon name={iconOf(skill)} /></span>
        <span className="sk-text">
          <b>{plain(skill.name)}</b>
          {total <= 10 ? (
            <span className="sk-steps">{skill.steps.map((s, i) => <i key={i} data-on={i < made} />)}</span>
          ) : (
            <span className="sk-steps"><i data-on="true" style={{ flex: made }} /><i style={{ flex: total - made }} /></span>
          )}
        </span>
      </div>
      {(status === "learned" || status === "locked") && (
        <span className="sk-badge"><Icon name={status === "learned" ? "check" : "lock"} /></span>
      )}
      <Handle type="source" position={Position.Bottom} title="Потяните, чтобы связать или добавить навык" />
    </div>
  );
});

/* ───────────── Связь ───────────── */

const EdgeActions = createContext(null);

const SkillEdge = memo(function SkillEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected, data }) {
  const remove = useContext(EdgeActions);
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const gradient = `grad-${id}`;
  const lit = data.state !== "off";
  return (
    <>
      {lit && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={sourceX} y1={sourceY} x2={targetX} y2={targetY}>
            <stop offset="0%" stopColor={data.colors[0]} />
            <stop offset="100%" stopColor={data.colors[1]} />
          </linearGradient>
        </defs>
      )}
      <BaseEdge
        path={path}
        interactionWidth={26}
        style={{ stroke: selected ? "#fff" : lit ? `url(#${gradient})` : "#3a3a48", strokeWidth: lit ? 2.5 : 1.75 }}
      />
      {data.state === "flow" && (
        <circle className="st-spark" r="4" fill="#fff" style={{ "--glow": data.colors[1] }}>
          <animateMotion dur="2.4s" repeatCount="indefinite" path={path} />
        </circle>
      )}
      {selected && (
        <EdgeLabelRenderer>
          <button
            type="button"
            className="st-cut nodrag nopan"
            aria-label="Убрать связь"
            title="Убрать связь"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
            onClick={() => remove(data.source, data.target)}
          >
            <Icon name="x" />
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  );
});

const nodeTypes = { skill: SkillNode };
const edgeTypes = { skill: SkillEdge };

/* ───────────── Форма навыка ───────────── */

function SkillForm({ skill, defaultRequires = [], skills, draft, onDraft, onSubmit, onCancel }) {
  const formId = useId();
  const [name, setName] = useState(draft?.name ?? (skill ? plain(skill.name) : ""));
  const [note, setNote] = useState(draft?.note ?? skill?.note ?? "");
  const [steps, setSteps] = useState(draft?.steps ?? skill?.steps.map((s) => s.text).join("\n") ?? "");
  const [requires, setRequires] = useState(draft?.requires ?? skill?.requires ?? defaultRequires);
  const [icon, setIcon] = useState(draft?.icon ?? (skill ? iconOf(skill) : "sparkles"));
  const [error, setError] = useState(null);
  useEffect(() => { onDraft?.({ name, note, steps, requires, icon }); }, [name, note, steps, requires, icon]);

  // Навык не может требовать сам себя или то, что из него растёт
  const blocked = skill ? descendantsOf(skill.id, skills) : new Set();
  const options = skills.filter((s) => s.id !== skill?.id && !blocked.has(s.id));

  const submit = (event) => {
    event.preventDefault();
    const lines = [...new Set(steps.split("\n").map((l) => l.trim()).filter(Boolean))];
    if (!name.trim()) return setError({ field: "name", text: "Введите название навыка" });
    if (!lines.length) return setError({ field: "steps", text: "Добавьте хотя бы один шаг" });
    const wasDone = new Map(skill?.steps.map((s) => [s.text, s.done]));
    onSubmit({
      ...skill,
      id: skill?.id ?? uid(),
      name: name.trim(),
      icon,
      note: note.trim(),
      requires,
      steps: lines.map((text) => ({ text, done: wasDone.get(text) ?? false })),
    });
  };

  const field = (key) => ({
    id: `${formId}-${key}`,
    "aria-invalid": error?.field === key || undefined,
    "aria-describedby": error?.field === key ? `${formId}-error` : undefined,
  });
  const errorFor = (key) =>
    error?.field === key && <p className="st-error" id={`${formId}-error`} role="alert">{error.text}</p>;

  return (
    <form className="st-form" onSubmit={submit} noValidate>
      <h2>{skill ? "Изменить навык" : "Новый навык"}</h2>

      <label htmlFor={`${formId}-name`}>Название</label>
      <input {...field("name")} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      {errorFor("name")}

      <label htmlFor={`${formId}-steps`}>Шаги, каждый с новой строки</label>
      <textarea {...field("steps")} rows={4} value={steps} onChange={(e) => setSteps(e.target.value)} />
      {errorFor("steps")}

      <label htmlFor={`${formId}-note`}>Описание</label>
      <input {...field("note")} value={note} onChange={(e) => setNote(e.target.value)} />

      <fieldset>
        <legend>Иконка</legend>
        <div className="st-icons">
          {PICKABLE.map((n) => (
            <label key={n} title={n}>
              <input type="radio" name={`${formId}-icon`} aria-label={n} checked={icon === n} onChange={() => setIcon(n)} />
              <Icon name={n} />
            </label>
          ))}
        </div>
      </fieldset>

      {options.length > 0 && (
        <fieldset>
          <legend>Что нужно выучить до него</legend>
          <div className="st-options">
            {options.map((s) => (
              <label key={s.id}>
                <input
                  type="checkbox"
                  checked={requires.includes(s.id)}
                  onChange={(e) =>
                    setRequires(e.target.checked ? [...requires, s.id] : requires.filter((r) => r !== s.id))
                  }
                />
                <span>{plain(s.name)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="st-actions">
        <button type="submit" className="st-primary">{skill ? "Сохранить" : "Добавить навык"}</button>
        <button type="button" className="st-second" onClick={onCancel}>Отмена</button>
      </div>
    </form>
  );
}

/* ───────────── Карточка навыка в панели ───────────── */

function SkillLinks({ title, skills, onSelect }) {
  if (!skills.length) return null;
  return (
    <div className="st-links">
      <h3>{title}</h3>
      <div>
        {skills.map((s) => (
          <button key={s.id} type="button" className="st-second" onClick={() => onSelect(s.id)}>
            <Icon name={isLearned(s) ? "check" : iconOf(s)} />{plain(s.name)}
          </button>
        ))}
      </div>
    </div>
  );
}

function SkillDetails({ skill, status, byId, skills, onSelect, onSteps, onAdd, onEdit, onRemove, onClose }) {
  const locked = status === "locked";
  const learned = status === "learned";
  const parents = skill.requires.map((id) => byId.get(id)).filter(Boolean);
  const next = skills.filter((s) => s.requires.includes(skill.id));

  return (
    <>
      <header data-status={status}>
        <span className="sk-icon"><Icon name={iconOf(skill)} /></span>
        <div>
          <h2>{plain(skill.name)}</h2>
          <p>{STATUS_TEXT[status]}, {countDone(skill)} из {skill.steps.length}</p>
        </div>
        <button type="button" className="st-tool" aria-label="Закрыть" title="Закрыть" onClick={onClose}><Icon name="x" /></button>
      </header>

      {skill.note && <p className="st-note">{skill.note}</p>}

      {locked && <SkillLinks title="Сначала выучите" skills={parents.filter((s) => !isLearned(s))} onSelect={onSelect} />}

      <fieldset className="st-steps" disabled={locked}>
        <legend className="st-hidden">Шаги</legend>
        {skill.steps.map((step, i) => (
          <label key={step.text}>
            <input
              type="checkbox"
              checked={step.done}
              onChange={() => onSteps(skill.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)))}
            />
            <span>{step.text}</span>
          </label>
        ))}
      </fieldset>

      {!locked && (
        <button
          type="button"
          className={learned ? "st-second" : "st-primary"}
          onClick={() => onSteps(skill.steps.map((s) => ({ ...s, done: !learned })))}
        >
          {learned ? "Снять отметки" : "Отметить всё"}
        </button>
      )}

      <SkillLinks title="Открывает" skills={next} onSelect={onSelect} />

      <footer>
        <button type="button" className="st-tool" onClick={onAdd}><Icon name="plus" />Следующий навык</button>
        <button type="button" className="st-tool" aria-label="Изменить" title="Изменить" onClick={onEdit}><Icon name="pencil" /></button>
        <button type="button" className="st-tool" aria-label="Удалить" title="Удалить" onClick={onRemove}><Icon name="trash-2" /></button>
      </footer>
    </>
  );
}

/* ───────────── Корневой компонент ───────────── */

function load(key, fallback) {
  try {
    const saved = key && JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) return saved;
  } catch { /* хранилище недоступно или повреждено */ }
  return normalize(fallback);
}

// Что показать первым: начатое, затем доступное, затем корень
function suggest(tree) {
  if (!tree?.skills.length) return null;
  const byId = new Map(tree.skills.map((s) => [s.id, s]));
  const pick = (status) => tree.skills.find((s) => getStatus(s, byId) === status);
  return (pick("started") ?? pick("open") ?? tree.skills[0]).id;
}

const NARROW = "(max-width: 899px)";
const isNarrow = () => matchMedia(NARROW).matches;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const ARIA = {
  "controls.ariaLabel": "Масштаб",
  "controls.zoomIn.ariaLabel": "Приблизить",
  "controls.zoomOut.ariaLabel": "Отдалить",
  "controls.fitView.ariaLabel": "Показать всё дерево",
  "minimap.ariaLabel": "Карта дерева",
  "handle.ariaLabel": "Точка связи",
  "node.a11yDescription.default": "Enter открывает навык",
  "node.a11yDescription.keyboardDisabled": "Enter открывает навык",
  "edge.a11yDescription.default": "Enter выбирает связь",
};

function Tree({ initialTrees = demoTrees, storageKey = "skill-tree", onChange, synced, view = {}, onView, intro }) {
  const [trees, setTrees] = useState(() => load(storageKey, initialTrees));
  const [treeId, setTreeId] = useState(() => view.treeId ?? trees[0]?.id ?? null);
  const [selectedId, setSelectedId] = useState(() =>
    view.selectedId !== undefined ? view.selectedId : isNarrow() ? null : suggest(trees[0]));
  const [mode, setMode] = useState(view.mode ?? "view"); // view | add | edit
  const [newTree, setNewTree] = useState(view.newTree ?? null); // текст поля или null
  const [draft, setDraft] = useState(view.draft ?? null);
  const [spawn, setSpawn] = useState(null); // куда поставить навык, если его вытянули на холст
  const [notice, setNotice] = useState(null); // { text, undo? }
  const [fresh, setFresh] = useState(null); // только что выученный
  const [edgeId, setEdgeId] = useState(null);
  const [narrow, setNarrow] = useState(isNarrow);
  const flow = useReactFlow();
  const wrap = useRef(null);

  const tree = trees.find((t) => t.id === treeId) ?? trees[0];
  const skills = tree?.skills ?? [];
  const colors = accentOf(tree?.id);
  const layout = useMemo(() => layoutTree(skills), [skills]);
  const { byId } = layout;
  const selected = byId.get(selectedId);
  const panelOpen = Boolean(selected) || mode === "add";

  /* Сохранение */
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; });
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(trees)); } catch { /* нет доступа */ }
    onChangeRef.current?.(trees);
  }, [trees, storageKey]);
  useEffect(() => { if (synced) setTrees(synced); }, [synced]);
  useEffect(() => {
    onView?.({ treeId, selectedId, mode, newTree, draft: mode === "view" ? null : draft });
  });
  useEffect(() => { if (mode === "view") { setDraft(null); setSpawn(null); } }, [mode]);
  useEffect(() => {
    const query = matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  /* Узлы и связи */
  const [nodes, setNodes] = useState([]);
  useEffect(() => {
    setNodes((before) => {
      const old = new Map(before.map((n) => [n.id, n]));
      return skills.map((skill) => {
        const status = getStatus(skill, byId);
        return {
          ...old.get(skill.id),
          id: skill.id,
          type: "skill",
          ...NODE,
          position: layout.position.get(skill.id),
          selected: skill.id === selectedId,
          data: { skill, status, fresh: fresh === skill.id },
          ariaLabel: `${plain(skill.name)}. ${STATUS_TEXT[status]}, шаги: ${countDone(skill)} из ${skill.steps.length}`,
        };
      });
    });
  }, [skills, layout, selectedId, fresh]);

  const edges = useMemo(() =>
    skills.flatMap((s) => s.requires.filter((r) => byId.has(r)).map((r) => {
      const id = `${r}--${s.id}`;
      const state = !isLearned(byId.get(r)) ? "off" : isLearned(s) ? "done" : getStatus(s, byId) === "locked" ? "done" : "flow";
      return {
        id, source: r, target: s.id, type: "skill", selected: id === edgeId,
        ariaLabel: `Связь: ${plain(byId.get(r).name)} открывает ${plain(s.name)}`,
        data: { state, colors, source: r, target: s.id },
      };
    })), [skills, byId, colors, edgeId]);

  /* Камера */
  const ready = useNodesInitialized();
  const frame = useCallback((animate) => {
    const duration = animate && !calm() ? 500 : 0;
    const box = wrap.current?.getBoundingClientRect();
    const all = flow.getNodes();
    if (!box || !all.length) return;
    const bounds = flow.getNodesBounds(all);
    const small = isNarrow();
    if (small && (box.width - 32) / bounds.width < 0.62) {
      // Дерево целиком на телефоне нечитаемо: показываем текущий навык и соседей
      const focus = layout.position.get(selectedId ?? suggest(tree));
      flow.setCenter(focus.x + NODE.width / 2, focus.y + NODE.height / 2 + 40, { zoom: 0.8, duration });
      return;
    }
    flow.fitView({
      duration, maxZoom: 1.05, minZoom: 0.3,
      padding: { top: intro ? "128px" : "92px", left: "28px", bottom: "56px", right: !small && panelOpen ? "404px" : "28px" },
    });
  }, [flow, layout, selectedId, tree, panelOpen, intro]);
  const framed = useRef(null);
  useEffect(() => {
    if (!ready || framed.current === tree?.id) return;
    framed.current = tree?.id;
    frame(false);
  }, [ready, tree?.id, frame]);

  // На узком экране панель закрывает низ: подводим навык в видимую часть
  useEffect(() => {
    if (!narrow || !ready || !selectedId || framed.current !== tree?.id) return;
    const p = layout.position.get(selectedId);
    const height = wrap.current?.clientHeight ?? 0;
    if (!p) return;
    const zoom = Math.max(flow.getZoom(), 0.7);
    flow.setCenter(p.x + NODE.width / 2, p.y + NODE.height / 2 + (height * 0.2) / zoom, { zoom, duration: calm() ? 0 : 350 });
  }, [selectedId, narrow, ready]);

  /* Действия */
  const setSkills = (next) => setTrees(trees.map((t) => (t.id === tree.id ? { ...t, skills: next } : t)));

  const select = (id) => {
    setSelectedId(id);
    setMode("view");
    setNotice(null);
    setEdgeId(null);
    setFresh(null);
  };
  const openTree = (t) => {
    setTreeId(t.id);
    select(narrow ? null : suggest(t));
  };

  const onNodesChange = (changes) => {
    const picked = changes.find((c) => c.type === "select" && c.selected);
    if (picked && picked.id !== selectedId) select(picked.id);
    setNodes((ns) => applyNodeChanges(changes.filter((c) => c.type !== "select" && c.type !== "remove"), ns));
  };
  const onNodeDragStop = (_, node) => {
    const was = layout.position.get(node.id);
    const pos = { x: Math.round(node.position.x), y: Math.round(node.position.y) };
    if (was.x === pos.x && was.y === pos.y) return;
    // Фиксируем всё дерево, чтобы остальные карточки не сдвинулись следом
    setSkills(skills.map((s) => ({ ...s, pos: s.id === node.id ? pos : layout.position.get(s.id) })));
  };
  const moved = skills.some((s) => s.pos);
  const tidy = () => {
    framed.current = null;
    setSkills(skills.map(({ pos, ...s }) => s));
  };

  const updateSteps = (steps) => {
    const updated = { ...selected, steps };
    const next = skills.map((s) => (s.id === selected.id ? updated : s));
    setSkills(next);
    if (isLearned(updated) && !isLearned(selected)) {
      const after = new Map(next.map((s) => [s.id, s]));
      const opened = next
        .filter((s) => getStatus(s, after) === "open" && getStatus(s, byId) === "locked")
        .map((s) => plain(s.name));
      setFresh(selected.id);
      setNotice({ text: opened.length ? `Навык выучен. Открылось: ${opened.join(", ")}` : "Навык выучен" });
    } else {
      setFresh(null);
      setNotice(null);
    }
  };

  const saveSkill = (skill) => {
    if (mode === "edit") {
      setSkills(skills.map((s) => (s.id === skill.id ? skill : s)));
    } else {
      const pos = spawn?.pos ?? (moved ? freeSpot(skill.requires[0], layout) : undefined);
      // Вытянутый навык остаётся там, где его отпустили, остальные не двигаются
      const others = pos ? skills.map((s) => ({ ...s, pos: layout.position.get(s.id) })) : skills;
      setSkills([...others, pos ? { ...skill, pos } : skill]);
      if (!pos) framed.current = null;
    }
    setSelectedId(skill.id);
    setMode("view");
    setNotice(null);
  };

  // Дети удалённого навыка переезжают на его основу, чтобы ветка не осыпалась
  const removeSkill = () => {
    const before = trees;
    const removed = selected;
    setSkills(skills
      .filter((s) => s.id !== removed.id)
      .map((s) =>
        s.requires.includes(removed.id)
          ? { ...s, requires: [...new Set([...s.requires.filter((r) => r !== removed.id), ...removed.requires])] }
          : s
      ));
    setSelectedId(null);
    setNotice({
      text: `Навык «${plain(removed.name)}» удалён`,
      undo: () => { setTrees(before); setSelectedId(removed.id); setNotice(null); },
    });
  };

  const canConnect = ({ source, target }) =>
    source !== target && !byId.get(target)?.requires.includes(source) && !descendantsOf(target, skills).has(source);
  const connect = ({ source, target }) => {
    if (canConnect({ source, target }))
      setSkills(skills.map((s) => (s.id === target ? { ...s, requires: [...s.requires, source] } : s)));
  };
  const disconnect = (source, target) => {
    const before = trees;
    setSkills(skills.map((s) => (s.id === target ? { ...s, requires: s.requires.filter((r) => r !== source) } : s)));
    setEdgeId(null);
    setNotice({ text: "Связь убрана", undo: () => { setTrees(before); setNotice(null); } });
  };
  // Связь отпустили на пустом месте — значит, там новый навык
  const onConnectEnd = (event, link) => {
    if (link.toNode || !link.fromNode || link.fromHandle?.type !== "source") return;
    const point = "changedTouches" in event ? event.changedTouches[0] : event;
    const at = flow.screenToFlowPosition({ x: point.clientX, y: point.clientY });
    if (Math.hypot(at.x - link.from.x, at.y - link.from.y) < 40) return;
    setSelectedId(link.fromNode.id);
    setDraft(null);
    setSpawn({ pos: { x: Math.round(at.x - NODE.width / 2), y: Math.round(at.y) } });
    setNotice(null);
    setMode("add");
  };

  const addTree = (event) => {
    event.preventDefault();
    const name = newTree.trim();
    if (!name) return;
    const created = { id: uid(), name, skills: [] };
    setTrees([...trees, created]);
    setNewTree(null);
    openTree(created);
  };
  const removeTree = () => {
    const before = trees;
    const removed = tree;
    const rest = trees.filter((t) => t.id !== removed.id);
    setTrees(rest);
    openTree(rest[0] ?? { id: null, skills: [] });
    setNotice({
      text: `Дерево «${removed.name}» удалено`,
      undo: () => { setTrees(before); openTree(removed); },
    });
  };

  return (
    <section className="st" lang="ru" ref={wrap} style={{ "--c1": colors[0], "--c2": colors[1] }}>
      <EdgeActions.Provider value={disconnect}>
        <ReactFlow
          colorMode="dark"
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStop={onNodeDragStop}
          onEdgeClick={(_, edge) => setEdgeId(edge.id)}
          onPaneClick={() => { if (mode === "view") select(null); }}
          onConnect={connect}
          onConnectEnd={onConnectEnd}
          isValidConnection={canConnect}
          connectionLineStyle={{ stroke: colors[1], strokeWidth: 2.5 }}
          nodesDraggable={!narrow}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          selectionKeyCode={null}
          minZoom={0.25}
          maxZoom={1.75}
          ariaLabelConfig={ARIA}
        >
          <Background gap={22} size={2} color="#383848" />
          <Controls showInteractive={false} onFitView={() => {}} fitViewOptions={{ padding: 0.15, duration: calm() ? 0 : 400 }} />
          {!narrow && skills.length > 0 && (
            <MiniMap
              pannable zoomable position="bottom-left" nodeBorderRadius={14}
              nodeColor={(n) => ({ learned: colors[0], started: colors[1], open: colors[1] }[n.data.status] ?? "#3a3a48")}
            />
          )}
        </ReactFlow>
      </EdgeActions.Provider>

      <div className="st-top">
        <nav aria-label="Деревья навыков">
          {trees.map((t) => {
            const learned = t.skills.filter(isLearned).length;
            const [a, b] = accentOf(t.id);
            return (
              <button
                key={t.id} type="button" aria-current={t.id === tree?.id || undefined} onClick={() => openTree(t)}
                style={{ "--c1": a, "--c2": b, "--p": t.skills.length ? learned / t.skills.length : 0 }}
              >
                <i aria-hidden="true" />{t.name}
                <span aria-label={`выучено ${learned} из ${t.skills.length}`}>{learned}/{t.skills.length}</span>
              </button>
            );
          })}
          {newTree === null ? (
            <button type="button" className="st-plus" aria-label="Новое дерево" title="Новое дерево" onClick={() => setNewTree("")}>
              <Icon name="plus" />
            </button>
          ) : (
            <form onSubmit={addTree} onKeyDown={(e) => e.key === "Escape" && setNewTree(null)}>
              <input
                autoFocus aria-label="Название дерева" placeholder="Например, английский"
                value={newTree} onChange={(e) => setNewTree(e.target.value)}
              />
              <button type="submit" className="st-primary" disabled={!newTree.trim()}>Создать</button>
              <button type="button" className="st-tool" aria-label="Отмена" onClick={() => setNewTree(null)}><Icon name="x" /></button>
            </form>
          )}
          {tree && skills.length > 0 && (
            <div className="st-tools">
              {moved && (
                <button type="button" className="st-tool" title="Разложить карточки заново" onClick={tidy}>
                  <Icon name="layout-grid" />Выровнять
                </button>
              )}
              <button type="button" className="st-tool" aria-label="Удалить дерево" title="Удалить дерево" onClick={removeTree}>
                <Icon name="trash-2" />
              </button>
            </div>
          )}
        </nav>
        {intro}
        <div className="st-status" role="status">
          {notice && (
            <p>
              <span>{notice.text}</span>
              {notice.undo && <button type="button" onClick={notice.undo}>Вернуть</button>}
            </p>
          )}
        </div>
      </div>

      {skills.length === 0 && mode === "view" && (
        <div className="st-empty">
          <h2>{tree ? "Здесь пока пусто" : "Деревьев пока нет"}</h2>
          <p>{tree ? "Начните с навыка, на котором держатся остальные." : "Нажмите плюс вверху и назовите направление, которое хотите развивать."}</p>
          {tree && (
            <div className="st-actions">
              <button type="button" className="st-primary" onClick={() => { setDraft(null); setMode("add"); }}>Добавить навык</button>
              <button type="button" className="st-second" onClick={removeTree}>Удалить дерево</button>
            </div>
          )}
        </div>
      )}

      {!narrow && skills.length > 0 && !panelOpen && (
        <p className="st-hint">Потяните за точку под карточкой, чтобы добавить следующий навык</p>
      )}

      {panelOpen && (
        <aside className="st-panel" aria-label="Навык">
          {mode === "view" ? (
            <SkillDetails
              key={selected.id}
              skill={selected}
              status={getStatus(selected, byId)}
              byId={byId}
              skills={skills}
              onSelect={select}
              onSteps={updateSteps}
              onAdd={() => { setDraft(null); setMode("add"); setNotice(null); }}
              onEdit={() => { setDraft(null); setMode("edit"); setNotice(null); }}
              onRemove={removeSkill}
              onClose={() => select(null)}
            />
          ) : (
            <SkillForm
              key={mode + selectedId + (spawn ? "drop" : "")}
              skill={mode === "edit" ? selected : undefined}
              defaultRequires={mode === "add" && selected ? [selected.id] : []}
              skills={skills}
              draft={draft}
              onDraft={setDraft}
              onSubmit={saveSkill}
              onCancel={() => setMode("view")}
            />
          )}
        </aside>
      )}
    </section>
  );
}

/**
 * @param initialTrees  начальные деревья (формат в skills.js)
 * @param storageKey    ключ localStorage; null — не сохранять
 * @param onChange      (trees) => void, если данные живут снаружи
 * @param synced        деревья, пришедшие извне; новый массив заменяет текущий
 * @param view, onView  восстановление и отслеживание открытого дерева, навыка и черновика
 * @param intro         строка под вкладками
 */
export default function SkillTree(props) {
  return <ReactFlowProvider><Tree {...props} /></ReactFlowProvider>;
}
