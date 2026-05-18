/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { Plus, Calendar, List, Search, Filter, Trash2, Edit3, CheckCircle2, Circle, Clock, Tag, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isSameDay, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isPast, isFuture } from 'date-fns';
import CalendarComponent from 'react-calendar';
import 'react-calendar/dist/Calendar.css';

import { Task, FilterType, SortType, Priority, TaskStatus } from './types';
import { cn } from './lib/utils';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('zentask-tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('date');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Form State
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    dueDate: string;
    priority: Priority;
    status: TaskStatus;
    tags: string[];
  }>({
    title: '',
    description: '',
    dueDate: format(new Date(), 'yyyy-MM-dd'),
    priority: 'medium',
    status: 'todo',
    tags: [],
  });

  useEffect(() => {
    localStorage.setItem('zentask-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          task.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
        
        if (filter === 'todo') return task.status === 'todo' && matchesSearch;
        if (filter === 'inprogress') return task.status === 'inprogress' && matchesSearch;
        if (filter === 'completed') return task.status === 'completed' && matchesSearch;
        return matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'date') return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        if (sortBy === 'priority') {
          const weights = { high: 3, medium: 2, low: 1 };
          return weights[b.priority] - weights[a.priority];
        }
        return a.title.localeCompare(b.title);
      });
  }, [tasks, filter, sortBy, searchQuery]);

  const addTask = () => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      ...formData,
      isCompleted: formData.status === 'completed',
      createdAt: new Date().toISOString(),
    };
    setTasks([newTask, ...tasks]);
    handleCloseModal();
  };

  const updateTask = () => {
    if (!editingTask) return;
    setTasks(tasks.map(t => t.id === editingTask.id ? { 
      ...t, 
      ...formData,
      isCompleted: formData.status === 'completed' 
    } : t));
    handleCloseModal();
  };

  const toggleStatus = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id !== id) return t;
      const statuses: TaskStatus[] = ['todo', 'inprogress', 'completed'];
      const currentIndex = statuses.indexOf(t.status);
      const nextStatus = statuses[(currentIndex + 1) % statuses.length];
      return { 
        ...t, 
        status: nextStatus,
        isCompleted: nextStatus === 'completed'
      };
    }));
  };

  const setTaskStatus = (id: string, status: TaskStatus) => {
    setTasks(tasks.map(t => t.id === id ? { 
      ...t, 
      status,
      isCompleted: status === 'completed'
    } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate.split('T')[0],
      priority: task.priority,
      status: task.status || (task.isCompleted ? 'completed' : 'todo'),
      tags: task.tags,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      dueDate: format(new Date(), 'yyyy-MM-dd'),
      priority: 'medium',
      status: 'todo',
      tags: [],
    });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-brand-bg p-6 gap-6">
      {/* Sidebar - Bento Block */}
      <aside className="w-72 bg-white border border-brand-border rounded-[40px] p-8 shadow-sm flex flex-col gap-10 hidden lg:flex">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-brand-primary rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <CheckCircle2 size={24} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-black tracking-tighter text-brand-text">NexTask</h1>
        </div>

        <div className="flex flex-col gap-6">
          <h2 className="text-[11px] font-black text-brand-secondary uppercase tracking-[0.2em]">Perspective</h2>
          <nav className="flex flex-col gap-2">
            <button 
              onClick={() => setView('list')}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
                view === 'list' ? "bg-indigo-50 text-brand-primary shadow-sm" : "text-brand-secondary hover:bg-slate-50"
              )}
            >
              <List size={20} />
              Overview
            </button>
            <button 
              onClick={() => setView('calendar')}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
                view === 'calendar' ? "bg-indigo-50 text-brand-primary shadow-sm" : "text-brand-secondary hover:bg-slate-50"
              )}
            >
              <Calendar size={20} />
              Timeline
            </button>
          </nav>
        </div>

        <div className="flex flex-col gap-6">
          <h2 className="text-[11px] font-black text-brand-secondary uppercase tracking-[0.2em]">Filter</h2>
          <div className="flex flex-col gap-1">
            {(['all', 'todo', 'inprogress', 'completed'] as FilterType[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold text-left capitalize transition-colors flex items-center justify-between",
                  filter === f ? "text-brand-text" : "text-brand-secondary hover:text-brand-text"
                )}
              >
                {f === 'todo' ? 'To Do' : f === 'inprogress' ? 'In Progress' : f}
                {filter === f && <div className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" />}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto">
          <div className="p-6 bg-slate-900 rounded-[32px] text-white">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">Focus Score</p>
            <div className="text-3xl font-black mb-3">82%</div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div className="bg-white h-full w-[82%] rounded-full shadow-[0_0_12px_rgba(255,255,255,0.4)]"></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col gap-6 overflow-hidden">
        {/* Top Bar - Bento Block */}
        <header className="bg-white border border-brand-border rounded-[32px] px-8 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-secondary group-focus-within:text-brand-primary transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-transparent rounded-[20px] py-3 pl-12 pr-4 text-sm font-semibold focus:outline-none focus:bg-white focus:border-indigo-100 transition-all"
              />
            </div>
          </div>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 bg-brand-primary text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg shadow-indigo-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus size={20} strokeWidth={3} />
            Create Task
          </button>
        </header>

        {/* Content Container */}
        <div className="flex-1 overflow-hidden grid grid-cols-12 gap-6">
          {/* Main Grid View */}
          <div className={cn(
            "bg-white border border-brand-border rounded-[40px] p-8 shadow-sm flex flex-col overflow-hidden",
            view === 'list' ? "col-span-12 xl:col-span-9" : "col-span-12 xl:col-span-8"
          )}>
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black tracking-tight">{view === 'list' ? 'Current Tasks' : 'Monthly View'}</h2>
              <div className="flex gap-2">
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortType)}
                  className="bg-slate-50 border border-slate-100 px-4 py-2 rounded-2xl text-xs font-bold text-brand-secondary focus:outline-none hover:bg-slate-100 transition-colors"
                >
                  <option value="date">Due Date</option>
                  <option value="priority">Priority</option>
                  <option value="title">Alphabetical</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <AnimatePresence mode="wait">
                {view === 'list' ? (
                  <motion.div 
                    key="list"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-4"
                  >
                    {filteredTasks.map((task) => (
                      <motion.div
                        key={task.id}
                        layout
                        className="group p-6 bg-slate-50 border border-slate-100 hover:border-indigo-200 hover:bg-white rounded-[32px] flex items-center gap-6 transition-all duration-300 hover:shadow-xl hover:shadow-black/5"
                      >
                        <button 
                          onClick={() => toggleStatus(task.id)}
                          className={cn(
                            "w-8 h-8 rounded-full border-[3px] flex items-center justify-center flex-shrink-0 transition-all",
                            task.status === 'completed' ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100" : 
                            task.status === 'inprogress' ? "bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-100" :
                            "border-slate-300"
                          )}
                        >
                          {task.status === 'completed' ? <CheckCircle2 size={16} strokeWidth={3} /> : 
                           task.status === 'inprogress' ? <Clock size={16} strokeWidth={3} /> : null}
                        </button>

                        <div className="flex-1">
                          <h3 className={cn(
                            "font-bold text-lg tracking-tight transition-all",
                            task.status === 'completed' ? "text-slate-400 line-through" : "text-brand-text"
                          )}>
                            {task.title}
                          </h3>
                          <div className="flex items-center gap-4 mt-1">
                            <span className={cn(
                              "px-2.5 py-0.5 text-[9px] font-black uppercase rounded-md tracking-wider",
                              task.priority === 'high' ? "bg-rose-500 text-white" :
                              task.priority === 'medium' ? "bg-indigo-500 text-white" :
                              "bg-slate-300 text-white"
                            )}>
                              {task.priority}
                            </span>
                            <span className={cn(
                              "px-2.5 py-0.5 text-[9px] font-black uppercase rounded-md tracking-wider",
                              task.status === 'completed' ? "bg-emerald-100 text-emerald-600" : 
                              task.status === 'inprogress' ? "bg-amber-100 text-amber-600" :
                              "bg-slate-100 text-slate-500"
                            )}>
                              {task.status === 'inprogress' ? 'In Progress' : task.status === 'todo' ? 'To Do' : task.status}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-brand-secondary font-bold">
                              <Calendar size={14} />
                              {format(parseISO(task.dueDate), 'MMM dd')}
                            </span>
                            {task.tags.map(tag => (
                              <span key={tag} className="px-2 py-0.5 bg-white border border-slate-100 rounded-lg text-[9px] font-black uppercase tracking-wider text-brand-secondary">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(task)} className="p-3 hover:bg-indigo-50 rounded-2xl text-brand-secondary hover:text-brand-primary transition-all">
                            <Edit3 size={18} />
                          </button>
                          <button onClick={() => deleteTask(task.id)} className="p-3 hover:bg-rose-50 rounded-2xl text-brand-secondary hover:text-rose-500 transition-all">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                    {filteredTasks.length === 0 && (
                      <div className="py-20 text-center">
                        <p className="text-brand-secondary font-black text-xl opacity-20 uppercase tracking-[0.2em]">Clear Horizon</p>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div 
                    key="calendar"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-full"
                  >
                    <CalendarComponent 
                      onChange={setSelectedDate as any} 
                      value={selectedDate}
                      tileContent={({ date }) => {
                        const dayTasks = tasks.filter(t => isSameDay(parseISO(t.dueDate), date));
                        if (dayTasks.length === 0) return null;
                        return (
                          <div className="flex gap-0.5 mt-1 justify-center">
                            {dayTasks.slice(0, 3).map((t) => (
                              <div 
                                key={t.id} 
                                className={cn(
                                  "w-1 h-1 rounded-full",
                                  t.priority === 'high' ? "bg-rose-500" : 
                                  t.priority === 'medium' ? "bg-indigo-500" : "bg-emerald-500"
                                )} 
                              />
                            ))}
                          </div>
                        );
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Side Info Panel - Bento Block */}
          <div className="hidden xl:flex xl:col-span-3 flex-col gap-6">
            <div className="bg-slate-900 rounded-[40px] p-8 text-white shadow-xl flex-1 flex flex-col">
              <h2 className="text-[11px] font-black text-white/40 uppercase tracking-[0.2em] mb-6">Upcoming</h2>
              <div className="space-y-4">
                {tasks
                  .filter(t => !t.isCompleted && isFuture(parseISO(t.dueDate)))
                  .sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
                  .slice(0, 4)
                  .map(t => (
                    <div key={t.id} className="flex gap-4">
                      <div className={cn(
                        "w-1 h-10 rounded-full",
                        t.priority === 'high' ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]" : "bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.4)]"
                      )} />
                      <div>
                        <h4 className="text-sm font-bold tracking-tight line-clamp-1">{t.title}</h4>
                        <p className="text-[10px] uppercase font-black text-white/40 tracking-wider mt-0.5">
                          {format(parseISO(t.dueDate), 'MMM dd')}
                        </p>
                      </div>
                    </div>
                  ))
                }
              </div>
              <div className="mt-auto pt-8">
                <div className="bg-white/5 border border-white/5 rounded-3xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Efficiency</span>
                    <Clock size={14} className="text-indigo-400" />
                  </div>
                  <div className="text-2xl font-black">2.4h <span className="text-xs font-bold text-emerald-400">avg/task</span></div>
                </div>
              </div>
            </div>

            <div className="bg-indigo-600 rounded-[40px] p-8 text-white shadow-lg shadow-indigo-200">
               <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
                  <Tag className="text-white" size={24} />
               </div>
               <h3 className="text-lg font-black tracking-tight">Active Labels</h3>
               <div className="flex flex-wrap gap-2 mt-4">
                  {Array.from(new Set(tasks.flatMap(t => t.tags))).slice(0, 6).map(tag => (
                    <span key={tag} className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-wider">
                      {tag}
                    </span>
                  ))}
               </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modal - Themed */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={handleCloseModal} className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-[48px] overflow-hidden shadow-2xl p-10 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-10">
                <h2 className="text-3xl font-black tracking-tighter">
                  {editingTask ? 'Edit Objective' : 'New Objective'}
                </h2>
                <button onClick={handleCloseModal} className="p-3 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                  <X size={24} strokeWidth={3} />
                </button>
              </div>

              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">Title</label>
                  <input 
                    type="text" 
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter task name..."
                    className="w-full bg-slate-50 text-xl font-bold rounded-3xl px-8 py-5 focus:outline-none focus:ring-1 focus:ring-indigo-200 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">Timeline</label>
                    <input 
                      type="date" 
                      value={formData.dueDate}
                      onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                      className="w-full bg-slate-50 font-bold rounded-3xl px-8 py-4 focus:outline-none focus:ring-1 focus:ring-indigo-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">Priority</label>
                    <select 
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                      className="w-full bg-slate-50 font-bold rounded-3xl px-8 py-4 focus:outline-none focus:ring-1 focus:ring-indigo-200"
                    >
                      <option value="low">Low Impact</option>
                      <option value="medium">Medium Impact</option>
                      <option value="high">Mission Critical</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">Status</label>
                  <div className="flex gap-3">
                    {(['todo', 'inprogress', 'completed'] as TaskStatus[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setFormData({ ...formData, status: s })}
                        className={cn(
                          "flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all border-2",
                          formData.status === s 
                            ? "bg-slate-900 text-white border-slate-900 shadow-lg" 
                            : "bg-slate-50 text-slate-400 border-transparent hover:bg-slate-100"
                        )}
                      >
                        {s === 'todo' ? 'To Do' : s === 'inprogress' ? 'In Progress' : s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">Tags (Enter to add)</label>
                  <input 
                    type="text" 
                    placeholder="E.g. Design, Dev..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val && !formData.tags.includes(val)) {
                          setFormData({ ...formData, tags: [...formData.tags, val] });
                          (e.target as HTMLInputElement).value = '';
                        }
                      }
                    }}
                    className="w-full bg-slate-50 font-bold rounded-3xl px-8 py-4 focus:outline-none focus:ring-1 focus:ring-indigo-200"
                  />
                  <div className="flex flex-wrap gap-2 mt-3 px-4">
                    {formData.tags.map(tag => (
                      <span key={tag} className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-2">
                        {tag} <X size={12} className="cursor-pointer" onClick={() => setFormData({ ...formData, tags: formData.tags.filter(t => t !== tag) })} />
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-12 flex gap-4">
                <button onClick={handleCloseModal} className="flex-1 py-5 rounded-[28px] font-bold text-slate-400 hover:bg-slate-50 transition-colors">Discard</button>
                <button 
                  onClick={editingTask ? updateTask : addTask}
                  disabled={!formData.title}
                  className="flex-[2] py-5 bg-brand-primary text-white rounded-[28px] font-black text-sm shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {editingTask ? 'Update Objective' : 'Command Action'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
