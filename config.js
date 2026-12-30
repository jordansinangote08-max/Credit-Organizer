// Supabase connection for cloud saving.
// Find both in Supabase: Project Settings → API (Project URL, and the "anon" / publishable key).
// The anon key is meant to be public; the table's Row Level Security keeps each person's data private.
window.PLANNER_CONFIG={
  supabaseUrl:'https://zcxjqtbextuqqvxvsjsk.supabase.co',
  supabaseAnonKey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjeGpxdGJleHR1cXF2eHZzanNrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1ODE0MzQsImV4cCI6MjEwNzE1NzQzNH0.BWs7sU_h8fZSgObMt8i3sjJkmjenatVVCc8eCKXxyB0'
};

// Load the follow-up fix layer (fixes.js) after app.js has booted. The "load" event fires once
// every deferred script, app.js included, has run, so its functions exist to be replaced.
window.addEventListener('load',()=>{
  const s=document.createElement('script');
  s.src='fixes.js?v=1';
  document.body.appendChild(s);
});
