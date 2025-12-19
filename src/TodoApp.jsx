import { useEffect, useState } from 'react';
import DatePicker from 'react-datepicker';
import { uk } from 'date-fns/locale';
import 'react-datepicker/dist/react-datepicker.css';
import './Todo.css';

const STORAGE_KEY_PREFIX = 'todo-with-cats:';
const USERS_KEY = 'users';
const CATEGORIES = ['Робота', 'Навчання', 'Спорт'];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

export default function TodoApp() {
  const [theme, setTheme] = useState(localStorage.getItem('app-theme') || 'dark');
  const [user, setUser] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupMode, setSignupMode] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [deadline, setDeadline] = useState('');

  const [filterCategory, setFilterCategory] = useState('Усі');
  const [filterStatus, setFilterStatus] = useState('Усі');
  const [filterView, setFilterView] = useState('active');
  const [search, setSearch] = useState('');
  
  const [draggedId, setDraggedId] = useState(null);

  // Оновлення теми при зміні
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  // Функція для отримання ключа завдань користувача
  const getUserStorageKey = (userId) => `${STORAGE_KEY_PREFIX}${userId}`;

  // Завантаження завдань поточного користувача
  useEffect(() => {
    if (!user) return;

    const storageKey = getUserStorageKey(user.id);
    const raw = localStorage.getItem(storageKey);
    
    if (!raw) {
      setTasks([]);
      return;
    }

    try {
      const data = JSON.parse(raw);
      setTasks(data.tasks || []);
      setFilterCategory(data.filterCategory || 'Усі');
      setFilterStatus(data.filterStatus || 'Усі');
      setSearch(data.search || '');
    } catch (e) {
      console.error('Помилка читання localStorage', e);
    }
  }, [user]);

  // Збереження завдань поточного користувача
  useEffect(() => {
    if (!user) return;

    const storageKey = getUserStorageKey(user.id);
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        tasks,
        filterCategory,
        filterStatus,
        search,
      })
    );
  }, [tasks, filterCategory, filterStatus, search, user]);

  // ============= АВТОРИЗАЦІЯ =============
  function handleLogin(e) {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const foundUser = users.find(u => u.email === loginEmail);
    
    if (!foundUser) {
      alert('Користувача не знайдено');
      return;
    }
    
    if (foundUser.password !== loginPassword) {
      alert('Неправильний пароль');
      return;
    }
    
    setUser(foundUser);
    setLoginEmail('');
    setLoginPassword('');
  }

  function handleSignup(e) {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    if (users.find(u => u.email === loginEmail)) {
      alert('Email вже зареєстрований');
      return;
    }
    
    const newUser = {
      id: uid(),
      email: loginEmail,
      password: loginPassword,
    };
    
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setUser(newUser);
    setLoginEmail('');
    setLoginPassword('');
    setSignupMode(false);
  }

  function handleLogout() {
    setTasks([]);
    setUser(null);
  }

  // ============= ЗАВДАННЯ =============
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
        archived: false,
        order: prev.filter(t => !t.archived).length,
        createdAt: new Date().toISOString(),
      },
      ...prev.filter(t => !t.archived),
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

  function archiveTask(id) {
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, archived: !t.archived } : t))
    );
  }

  function removeTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  function isOverdue(task) {
    return task.deadline && !task.done && new Date(task.deadline) < new Date();
  }

  // ============= DRAG-AND-DROP =============
  function handleDragStart(id) {
    setDraggedId(id);
  }

  function handleDragOver(e) {
    e.preventDefault();
  }

  function handleDrop(targetId) {
    if (!draggedId || draggedId === targetId) return;

    setTasks(prev => {
      const draggedTask = prev.find(t => t.id === draggedId);
      const targetTask = prev.find(t => t.id === targetId);

      if (!draggedTask || !targetTask || draggedTask.archived || targetTask.archived) return prev;

      const draggedOrder = draggedTask.order;
      const targetOrder = targetTask.order;

      return prev.map(t => {
        if (t.id === draggedId) return { ...t, order: targetOrder };
        if (t.id === targetId) return { ...t, order: draggedOrder };
        return t;
      }).sort((a, b) => a.order - b.order);
    });

    setDraggedId(null);
  }

  // ============= ФІЛЬТРУВАННЯ =============
  const filtered = tasks
    .filter(t => filterView === 'archived' ? t.archived : !t.archived)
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

  // ============= РЕНДЕР =============
  if (!user) {
    return (
      <div className="todo-container" style={{maxWidth: '400px'}}>
        <h1 className="todo-title">To-Do App</h1>
        
        <form className="todo-form" onSubmit={signupMode ? handleSignup : handleLogin}>
          <input
            className="todo-input"
            placeholder="Email"
            value={loginEmail}
            onChange={e => setLoginEmail(e.target.value)}
            type="email"
            style={{width: '100%'}}
          />
          <input
            className="todo-input"
            placeholder="Пароль"
            value={loginPassword}
            onChange={e => setLoginPassword(e.target.value)}
            type="password"
            style={{width: '100%'}}
          />
          <button className="todo-button" style={{width: '100%'}}>
            {signupMode ? 'Реєстрація' : 'Вхід'}
          </button>
        </form>
        
        <button 
          className="todo-button secondary"
          onClick={() => setSignupMode(!signupMode)}
          style={{width: '100%', marginTop: '10px'}}
        >
          {signupMode ? 'Вже є акаунт?' : 'Створити акаунт'}
        </button>
      </div>
    );
  }

  return (
    <div className="todo-container">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px'}}>
        <h1 className="todo-title">Веб-застосунок для управління задачами</h1>
        <div style={{display: 'flex', gap: '8px', alignItems: 'center'}}>          <button 
            className="todo-button secondary" 
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Світла тема' : 'Темна тема'}
            style={{padding: '6px 12px', fontSize: '16px'}}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>          <small style={{color: 'var(--muted)'}}>{user.email}</small>
          <button className="todo-button secondary" onClick={handleLogout} style={{padding: '6px 12px', fontSize: '12px'}}>
            Вихід
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="todo-progress-container">
        <div className="todo-progress-bar">
          <div 
            className="todo-progress-fill"
            style={{width: tasks.filter(t => !t.archived).length > 0 ? `${(tasks.filter(t => t.done && !t.archived).length / tasks.filter(t => !t.archived).length) * 100}%` : '0%'}}
          ></div>
        </div>
        <div className="todo-progress-text">
          {tasks.filter(t => t.done && !t.archived).length}/{tasks.filter(t => !t.archived).length}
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

        <DatePicker
          selected={deadline ? new Date(deadline) : null}
          onChange={(date) => setDeadline(date ? date.toISOString() : '')}
          showTimeSelect
          timeFormat="HH:mm"
          dateFormat="dd.MM.yyyy HH:mm"
          placeholderText="Вибрати дату"
          className="todo-date"
          locale={uk}
          timeCaption="Час"
        />

        <button className="todo-button">Додати</button>
      </form>

      <div className="todo-filters">
        <select
          className="todo-select"
          value={filterView}
          onChange={e => setFilterView(e.target.value)}
        >
          <option value="active">Активні</option>
          <option value="archived">Архів</option>
        </select>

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

        {filterView === 'active' && (
          <select
            className="todo-select"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option>Усі</option>
            <option>Активні</option>
            <option>Виконані</option>
          </select>
        )}

        <input
          className="todo-search"
          placeholder="Пошук"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="todo-list">
        {filtered.length === 0 && <div>Нічого не знайдено</div>}

        {filtered.map((task, idx) => (
          <div 
            key={task.id} 
            className={`todo-item ${task.done ? 'done' : ''}`}
            draggable={!task.archived}
            onDragStart={() => handleDragStart(task.id)}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(task.id)}
            style={{cursor: !task.archived ? 'grab' : 'default'}}
          >
            <div style={{display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1}}>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => toggleDone(task.id)}
              />
              <div>
                <strong>{task.title}</strong>
                <span className="todo-category" data-category={task.category}>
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
            </div>

            <div className="todo-actions">
              <button onClick={() => archiveTask(task.id)} title={task.archived ? 'Розархівувати' : 'Архівувати'}>
                📦
              </button>
              <button onClick={() => removeTask(task.id)}>✖</button>
            </div>
          </div>
        ))}
      </div>

      <div className="todo-footer">
        Всього: {tasks.filter(t => !t.archived).length} • Активні:{' '}
        {tasks.filter(t => !t.done && !t.archived).length} • Виконані:{' '}
        {tasks.filter(t => t.done && !t.archived).length} • Архів:{' '}
        {tasks.filter(t => t.archived).length}
      </div>
    </div>
  );
}
