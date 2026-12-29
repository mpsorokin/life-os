import type { ReactNode, Ref } from 'react';

interface Props {
  title: ReactNode;
  titleRef?: Ref<HTMLHeadingElement>;
  titleClass?: string;
  focusable?: boolean; // the focus can be moved to the title
  beside?: ReactNode; // a button right after the title
  about?: ReactNode; // a line under the title
  noPrint?: boolean;
  children?: ReactNode; // tabs, switches and buttons
}

// The top of a page: what it is and what can be done on it
export function PageHead({
  title: text,
  titleRef,
  titleClass,
  focusable,
  beside,
  about,
  noPrint,
  children,
}: Props) {
  const heading = (
    <h1
      ref={titleRef}
      className={titleClass}
      tabIndex={focusable ? -1 : undefined}
    >
      {text}
    </h1>
  );
  const title = beside ? (
    <div className="head-title">
      {heading}
      {beside}
    </div>
  ) : (
    heading
  );
  return (
    <div className="page-head" data-noprint={noPrint ? '' : undefined}>
      {about === undefined ? (
        title
      ) : (
        <div>
          {title}
          <p className="muted">{about}</p>
        </div>
      )}
      <div className="head-actions">{children}</div>
    </div>
  );
}
