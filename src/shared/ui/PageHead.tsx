import type { ReactNode, Ref } from 'react';

interface Props {
  title: ReactNode;
  titleRef?: Ref<HTMLHeadingElement>;
  titleClass?: string;
  focusable?: boolean; // the focus can be moved to the title
  about?: ReactNode; // a line under the title
  aboutId?: string;
  noPrint?: boolean;
  children?: ReactNode; // tabs, switches and buttons
}

// The top of a page: what it is and what can be done on it
export function PageHead({
  title: text,
  titleRef,
  titleClass,
  focusable,
  about,
  aboutId,
  noPrint,
  children,
}: Props) {
  const title = (
    <h1
      ref={titleRef}
      className={titleClass}
      tabIndex={focusable ? -1 : undefined}
    >
      {text}
    </h1>
  );
  return (
    <div className="page-head" data-noprint={noPrint ? '' : undefined}>
      {about === undefined ? (
        title
      ) : (
        <div>
          {title}
          <p className="muted" id={aboutId}>
            {about}
          </p>
        </div>
      )}
      <div className="head-actions">{children}</div>
    </div>
  );
}
