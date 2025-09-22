import React, { useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import axios from 'axios';
import './App.css';

axios.defaults.headers.common['X-CSRFToken'] = Cookies.get('csrftoken');

// L'URL de l'API backend
const API_URL = '/api/tasks/';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [editingTodoId, setEditingTodoId] = useState(null); // ID de la tâche en édition
  const [editedTodoTitle, setEditedTodoTitle] = useState(''); // Nouveau titre de la tâche

  // Fonction pour récupérer les tâches (GET)
  useEffect(() => {
    const fetchTodos = async () => {
      try {
        const response = await axios.get(API_URL);
        setTodos(response.data);
      } catch (error) {
        console.error("Erreur lors de la récupération des tâches :", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTodos();
  }, []);

  // Fonction pour ajouter une tâche (POST)
  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;

    try {
      const response = await axios.post(API_URL, { title: newTodoTitle });
      setTodos([...todos, response.data]);
      setNewTodoTitle('');
    } catch (error) {
      console.error("Erreur lors de l'ajout de la tâche :", error);
    }
  };

  // Fonction pour supprimer une tâche (DELETE)
  const handleDeleteTodo = async (id) => {
    try {
      await axios.delete(`${API_URL}${id}/`);
      setTodos(todos.filter(todo => todo.id !== id));
    } catch (error) {
      console.error("Erreur lors de la suppression de la tâche :", error);
    }
  };

  // Fonction pour basculer l'état "terminé" d'une tâche (PUT)
  const handleToggleComplete = async (todo) => {
    const updatedTodo = { ...todo, completed: !todo.completed };
    try {
      const response = await axios.put(`${API_URL}${todo.id}/`, updatedTodo);
      const newTodos = todos.map(t => (t.id === todo.id ? response.data : t));
      setTodos(newTodos);
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la tâche :", error);
    }
  };

  // Fonction pour démarrer l'édition
  const handleStartEditing = (todo) => {
    setEditingTodoId(todo.id);
    setEditedTodoTitle(todo.title);
  };

  // Fonction pour mettre à jour une tâche
  const handleUpdateTodo = async (id) => {
    if (!editedTodoTitle.trim()) return;
    try {
      const updatedTodo = { title: editedTodoTitle };
      const response = await axios.put(`${API_URL}${id}/`, updatedTodo);
      const newTodos = todos.map(t => (t.id === id ? response.data : t));
      setTodos(newTodos);
      setEditingTodoId(null);
      setEditedTodoTitle('');
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la tâche :", error);
    }
  };

  if (isLoading) {
    return <div className="loading">Chargement des tâches...</div>;
  }

  return (
    <div className="App">
      <h1>To-Do List</h1>
      <form onSubmit={handleAddTodo}>
        <input
          type="text"
          value={newTodoTitle}
          onChange={(e) => setNewTodoTitle(e.target.value)}
          placeholder="Ajouter une nouvelle tâche"
        />
        <button type="submit">Ajouter</button>
      </form>
      <ul className="todo-list">
        {todos.map(todo => (
          <li key={todo.id} className={todo.completed ? 'completed' : ''}>
            {editingTodoId === todo.id ? (
              // Si la tâche est en cours d'édition, afficher un champ de saisie
              <>
                <input
                  type="text"
                  value={editedTodoTitle}
                  onChange={(e) => setEditedTodoTitle(e.target.value)}
                />
                <button onClick={() => handleUpdateTodo(todo.id)}>Enregistrer</button>
                <button onClick={() => setEditingTodoId(null)}>Annuler</button>
              </>
            ) : (
              // Sinon, afficher la tâche et les boutons d'action
              <>
                <span onClick={() => handleToggleComplete(todo)}>{todo.title}</span>
                <button onClick={() => handleDeleteTodo(todo.id)}>Supprimer</button>
                <button onClick={() => handleStartEditing(todo)}>Modifier</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;