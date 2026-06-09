'use client';

import { TreeNode } from '@/hooks/useWebSocket';

interface FolderTreeProps {
  tree: TreeNode[];
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function TreeItem({ node }: { node: TreeNode }) {
  return (
    <>
      <li className="tree-item" style={{ paddingLeft: `${20 + node.depth * 20}px` }}>
        <span className={`tree-icon ${node.isDir ? 'dir' : 'file'}`}>
          {node.isDir ? '📁' : '📄'}
        </span>
        <span className="tree-name">{node.name}</span>
        {!node.isDir && node.size !== undefined && (
          <span className="tree-size">{formatSize(node.size)}</span>
        )}
      </li>
      {node.isDir && node.children && node.children.map((child) => (
        <TreeItem key={child.path} node={child} />
      ))}
    </>
  );
}

export default function FolderTree({ tree }: FolderTreeProps) {
  if (tree.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <span className="card-title-icon">🗂️</span>
            Folder Structure
          </div>
        </div>
        <div className="card-body">
          <div className="tree-empty">
            <div style={{ fontSize: '28px', marginBottom: '10px', opacity: 0.5 }}>📂</div>
            <p>No files in watched folder</p>
            <p style={{ fontSize: '12px', marginTop: '6px', color: 'var(--text-muted)' }}>
              Add files to see the tree
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <span className="card-title-icon">🗂️</span>
          Folder Structure
        </div>
        <span className="card-badge" style={{ background: 'var(--accent-amber-dim)', color: 'var(--accent-amber)' }}>
          {tree.length} items
        </span>
      </div>
      <div className="card-body" style={{ maxHeight: '400px' }}>
        <ul className="tree-list">
          {tree.map((node) => (
            <TreeItem key={node.path} node={node} />
          ))}
        </ul>
      </div>
    </div>
  );
}
