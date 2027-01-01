import { useState, type SubmitEvent } from 'react';
import { ProjectSelect, type Project } from '@/entities/planner/index.ts';
import { startTracking } from '@/features/track-time/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  running: boolean; // nothing to start then, but the text typed here stays
  projects: Project[];
  project: string | null;
  onProject: (id: string | null) => void;
}

// Starts the timer: what the work is and for which project
export default function StartForm(props: Props) {
  const { running, projects, project, onProject } = props;
  const [note, setNote] = useState('');
  if (running) return null;
  const start = (event: SubmitEvent) => {
    event.preventDefault();
    startTracking({ project, note: note.trim() });
    setNote('');
  };
  return (
    <form className="card time-start" data-noprint onSubmit={start}>
      <input
        aria-label="What are you working on"
        placeholder="What are you working on?"
        enterKeyHint="go"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <ProjectSelect
        label="Project"
        projects={projects}
        value={project}
        onChange={onProject}
      />
      <b className="time-zero" aria-hidden="true">
        00:00:00
      </b>
      <button type="submit" className="btn">
        <Icon name="timer" />
        Track time
      </button>
    </form>
  );
}
