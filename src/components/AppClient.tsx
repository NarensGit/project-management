"use client";

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Project, Task, TaskStatus, User } from '@/lib/types';

type LoginResponse = {
  accessToken: string;
  user: User;
  workspaceId: string;
};

export default function AppClient() {
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [err, setErr] = useState('');

  const [email, setEmail] = useState('admin@pmapp.local');
  const [password, setPassword] = useState('admin123');

  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('TODO');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MANAGER' | 'MEMBER'>('MEMBER');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL');
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(false);

  const canInvite = useMemo(() => user?.role === 'ADMIN' || user?.role === 'MANAGER', [user]);
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        (task.description || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || task.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [tasks, search, statusFilter]);

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'TODO').length;
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const done = tasks.filter((t) => t.status === 'DONE').length;
    return { total, todo, inProgress, done };
  }, [tasks]);

  useEffect(() => {
    const saved = localStorage.getItem('pmapp-auth');
    if (saved) {
      const parsed = JSON.parse(saved) as { token: string; user: User };
      setToken(parsed.token);
      setUser(parsed.user);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void loadProjects(token);
  }, [token]);

  useEffect(() => {
    if (!token || !selectedProjectId) return;
    void loadTasks(selectedProjectId, token);
  }, [token, selectedProjectId]);

  async function login() {
    try {
      setErr('');
      setLoading(true);
      const data = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.accessToken);
      setUser(data.user);
      localStorage.setItem('pmapp-auth', JSON.stringify({ token: data.accessToken, user: data.user }));
    } catch (e: any) {
      setErr(e.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function loadProjects(authToken = token) {
    const data = await api<Project[]>('/projects', {}, authToken);
    setProjects(data);
    if (data.length && !selectedProjectId) setSelectedProjectId(data[0].id);
  }

  async function loadTasks(projectId: string, authToken = token) {
    const data = await api<Task[]>(`/projects/${projectId}/tasks`, {}, authToken);
    setTasks(data);
  }

  async function createProject() {
    try {
      setLoading(true);
      await api('/projects', {
        method: 'POST',
        body: JSON.stringify({ name: projectName, description: projectDesc }),
      }, token);
      setProjectName('');
      setProjectDesc('');
      await loadProjects();
      setBanner('Project created successfully');
    } catch (e: any) {
      setErr(e.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  }

  async function createTask() {
    if (!selectedProjectId) return;
    try {
      setLoading(true);
      await api(`/projects/${selectedProjectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({ title: taskTitle, description: taskDescription, dueDate: taskDue || undefined, status: taskStatus }),
      }, token);
      setTaskTitle('');
      setTaskDescription('');
      setTaskDue('');
      setTaskStatus('TODO');
      await loadTasks(selectedProjectId);
      setBanner('Task created successfully');
    } catch (e: any) {
      setErr(e.message || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  }

  async function updateTaskStatus(taskId: string, status: TaskStatus) {
    try {
      setLoading(true);
      await api(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }, token);
      await loadTasks(selectedProjectId);
      setBanner('Task status updated');
    } catch (e: any) {
      setErr(e.message || 'Failed to update task');
    } finally {
      setLoading(false);
    }
  }

  async function sendInvite() {
    try {
      setLoading(true);
      await api('/auth/invite', {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      }, token);
      setInviteEmail('');
      setBanner('Invite sent successfully');
    } catch (e: any) {
      setErr(e.message || 'Failed to send invite');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('pmapp-auth');
    setToken('');
    setUser(null);
    setProjects([]);
    setTasks([]);
  }

  if (!token || !user) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <span className="eyebrow">Project Management</span>
          <h1 className="page-title">Extraordinary PM App</h1>
          <p className="muted">Login to assign and manage all work with clarity.</p>
          <div className="field"><label>Email</label><input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <button className="btn-primary" onClick={login}>Login</button>
          {err ? <p style={{ color: '#fca5a5' }}>{err}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <span className="eyebrow">Workspace</span>
          <h1 className="page-title">Dashboard</h1>
          <p className="muted">Welcome {user.name} ({user.role})</p>
        </div>
        <div className="actions-row">
          {loading ? <span className="chip">Saving...</span> : null}
          <button className="btn-ghost" onClick={logout}>Logout</button>
        </div>
      </div>

      {banner ? (
        <div className="banner">
          <span>{banner}</span>
          <button className="btn-link" onClick={() => setBanner('')}>Dismiss</button>
        </div>
      ) : null}
      {err ? <p className="error-text">{err}</p> : null}

      <div className="stats-grid">
        <div className="stat-card"><p>Total Tasks</p><h3>{taskStats.total}</h3></div>
        <div className="stat-card"><p>To Do</p><h3>{taskStats.todo}</h3></div>
        <div className="stat-card"><p>In Progress</p><h3>{taskStats.inProgress}</h3></div>
        <div className="stat-card"><p>Done</p><h3>{taskStats.done}</h3></div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>Create Project</h3>
          <div className="field"><label>Name</label><input value={projectName} onChange={(e) => setProjectName(e.target.value)} /></div>
          <div className="field"><label>Description</label><textarea value={projectDesc} onChange={(e) => setProjectDesc(e.target.value)} /></div>
          <button className="btn-primary" onClick={createProject}>Create Project</button>
        </div>

        {canInvite ? (
          <div className="card">
            <h3>Invite Teammate</h3>
            <div className="field"><label>Email</label><input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} /></div>
            <div className="field"><label>Role</label><select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as any)}><option>MEMBER</option><option>MANAGER</option><option>ADMIN</option></select></div>
            <button className="btn-primary" onClick={sendInvite}>Send Invite</button>
          </div>
        ) : (
          <div className="card"><h3>Role Access</h3><p>Only managers/admins can send invites.</p></div>
        )}
      </div>

      <div className="card mt-16">
        <h3>Projects</h3>
        <div className="flex mb-12">
          <label>Active Project</label>
          <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}>
            <option value="">Select project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn-ghost" onClick={() => loadProjects()}>Refresh</button>
        </div>
      </div>

      <div className="grid grid-2 mt-16">
        <div className="card">
          <h3>Create Task</h3>
          <div className="field"><label>Title</label><input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} /></div>
          <div className="field"><label>Description</label><textarea value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} /></div>
          <div className="field"><label>Due Date</label><input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} /></div>
          <div className="field"><label>Status</label><select value={taskStatus} onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}><option value="TODO">TODO</option><option value="IN_PROGRESS">IN_PROGRESS</option><option value="DONE">DONE</option></select></div>
          <button className="btn-primary" onClick={createTask} disabled={!selectedProjectId}>Create Task</button>
        </div>

        <div className="card">
          <div className="section-head">
            <h3>Task Board</h3>
            <div className="actions-row">
              <input
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="search-input"
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TaskStatus)}>
                <option value="ALL">All</option>
                <option value="TODO">TODO</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="DONE">DONE</option>
              </select>
            </div>
          </div>
          <table className="table">
            <thead><tr><th>Title</th><th>Status</th><th>Due</th><th>Update</th></tr></thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id}>
                  <td>{task.title}</td>
                  <td><span className="badge">{task.status}</span></td>
                  <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}</td>
                  <td>
                    <select value={task.status} onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}>
                      <option value="TODO">TODO</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="DONE">DONE</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTasks.length === 0 ? <p className="muted mt-16">No tasks match your filters yet.</p> : null}
        </div>
      </div>
    </div>
  );
}
