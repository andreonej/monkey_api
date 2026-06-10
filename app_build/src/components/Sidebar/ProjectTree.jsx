import React, { useState } from 'react';
import TreeItem from './TreeItem';
import useWorkspaceStore from '../../store/workspaceStore';
import useRequestStore from '../../store/requestStore';

/**
 * ProjectTree — Renders the hierarchical tree of folders and requests
 */
export default function ProjectTree() {
  const { projectTree } = useWorkspaceStore();
  const { openRequest, activeTabId } = useRequestStore();

  if (!projectTree || projectTree.length === 0) {
    return (
      <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
        <p className="empty-state-text">
          No requests yet. Use the + button to add a request or folder.
        </p>
      </div>
    );
  }

  return (
    <div className="project-tree">
      {projectTree.map((item) => (
        <TreeItem
          key={item.id}
          item={item}
          depth={0}
          onSelect={(item) => {
            if (item.type === 'request') {
              openRequest(item);
            }
          }}
          activeId={activeTabId}
        />
      ))}
    </div>
  );
}
