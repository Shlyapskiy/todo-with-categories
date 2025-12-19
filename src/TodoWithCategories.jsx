import { useEffect, useState } from 'react';
import './Todo.css';

const STORAGE_KEY = 'todo-with-cats:v2';
const CATEGORIES = ['Робота', 'Навчання', 'Спорт'];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

export default function TodoWithCategories() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [deadline, setDeadline] = useState('');

  const [filterCategory, setFilterCategory] = useState('Усі');
  const [filterStatus, setFilterStatus] = useState('Усі');
  const [search, setSearch] = useState('');

  // 🔹 Завантаження ВСІЄЇ інформації
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const data = JSON.parse(raw);
      setTasks(data.tasks || []);
      setFilterCategory(data.filterCategory || 'Усі');
      setFilterStatus(data.filterStatus || 'Усі');
      setSearch(data.search || '');
    } catch (e) {
      console.error('Помилка читання localStorage', e);
    }
  }, []);

  // 🔹 Збереження ВСІЄЇ інформації
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tasks,
        filterCategory,
        filterStatus,
        search,
      })
    );
  }, [tasks, filterCategory, filterStatus, search]);

  function addTask(e) {
    e.preventDefault();
    if (!title.trim()) return;

    setTasks(prev => [
      {
        id: uid(),
        title: title.trim(),
        category,
        deadline: deadline || null,
        done: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    setTitle('');
    setDeadline('');
    setCategory(CATEGORIES[0]);
  }

  function toggleDone(id) {
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function removeTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  function isOverdue(task) {
    return task.deadline && !task.done && new Date(task.deadline) < new Date();
  }

  const filtered = tasks
    .filter(t =>
      filterCategory === 'Усі' ? true : t.category === filterCategory
    )
    .filter(t =>
      filterStatus === 'Усі'
        ? true
        : filterStatus === 'Виконані'
        ? t.done
        : !t.done
    )
    .filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="todo-container">
      <h1 className="todo-title">Вебзастосунок для управління задачами</h1>

      {/* Progress bar */}
      <div className="todo-progress-container">
        <div className="todo-progress-bar">
          <div 
            className="todo-progress-fill"
            style={{width: tasks.length > 0 ? `${(tasks.filter(t => t.done).length / tasks.length) * 100}%` : '0%'}}
          ></div>
        </div>
        <div className="todo-progress-text">
          {tasks.filter(t => t.done).length}/{tasks.length}
        </div>
      </div>

      <form className="todo-form" onSubmit={addTask}>
        <input
          className="todo-input"
          placeholder="Назва задачі"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />

        <select
          className="todo-select"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          {CATEGORIES.map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <input
          type="datetime-local"
          className="todo-date"
          value={deadline}
          onChange={e => setDeadline(e.target.value)}
        />

        <button className="todo-button">Додати</button>
      </form>

      <div className="todo-filters">
        <select
          className="todo-select"
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
        >
          <option>Усі</option>
          {CATEGORIES.map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select
          className="todo-select"
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
        >
          <option>Усі</option>
          <option>Активні</option>
          <option>Виконані</option>
        </select>

        <input
          className="todo-search"
          placeholder="Пошук"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="todo-list">
        {filtered.length === 0 && <div>Нічого не знайдено</div>}

        {filtered.map(task => (
          <div key={task.id} className={`todo-item ${task.done ? 'done' : ''}`}>
            <div>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => toggleDone(task.id)}
              />
              <strong>{task.title}</strong>
              <span className="todo-category"
              data-category={task.category}
              >
              {task.category}
              </span>

              {isOverdue(task) && (
                <span className="todo-category todo-overdue">
                  Протерміновано
                </span>
              )}

              <div className="todo-meta">
                Дедлайн: {formatDate(task.deadline)}
              </div>
            </div>

            <div className="todo-actions">
              <button onClick={() => removeTask(task.id)}>✖</button>
            </div>
          </div>
        ))}
      </div>

      <div className="todo-footer">
        Всього: {tasks.length} • Активні:{' '}
        {tasks.filter(t => !t.done).length} • Виконані:{' '}
        {tasks.filter(t => t.done).length}
      </div>
    </div>
  );
}
