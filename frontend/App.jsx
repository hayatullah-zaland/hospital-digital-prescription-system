import { useState } from 'react';

export default function App() {
  // دا کوچنی counter د React د کار کولو د کتنې لپاره دی.
  const [count, setCount] = useState(0);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="mb-3 text-sm font-semibold text-primary">Hospital Digital Prescription System</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Our frontend starts here.</h1>
        <p className="mt-4 leading-7 text-slate-600">
          React and Tailwind CSS are ready. This is the starting page for our university project.
        </p>
        <p className="mt-4 font-medium text-secondary">Ready to build, one step at a time.</p>
        <button
          type="button"
          onClick={() => setCount(count + 1)}
          className="mt-6 rounded-lg bg-primary px-5 py-3 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          Test React
        </button>
        <p className="mt-3 text-sm text-slate-600" role="status">Button clicks: {count}</p>
      </section>
    </main>
  );
}
