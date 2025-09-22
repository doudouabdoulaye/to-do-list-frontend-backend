import React, { useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import axios from 'axios';
import './App.css';

// Configuration d'Axios pour inclure le jeton CSRF nécessaire aux requêtes sécurisées
axios.defaults.headers.common['X-CSRFToken'] = Cookies.get('csrftoken');

// URL de base de l'API
const API_URL = '/api/tasks/';

function App() {
  // Déclaration des états pour gérer les données et l'UI
  const [todos, setTodos] = useState([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [editingTodoId, setEditingTodoId] = useState(null);
  const [editedTodoTitle, setEditedTodoTitle] = useState('');

  // Hook pour récupérer les tâches une seule fois au chargement du composant
  useEffect(() => {
    const fetchTodos = async () => {
      try {
        const response = await axios.get(API_URL);
        // Ajout d'un état "en cours" par défaut si l'API ne le fournit pas.
        const tasksWithStatus = response.data.map(task => ({
          ...task,
          status: task.completed ? 'Terminé' : 'À faire'
        }));
        setTodos(tasksWithStatus);
      } catch (error) {
        console.error("Erreur lors de la récupération des tâches :", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTodos();
  }, []);

  // Gère la soumission du formulaire pour ajouter une nouvelle tâche (POST)
  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;

    try {
      const response = await axios.post(API_URL, { title: newTodoTitle, completed: false });
      // Ajout de la nouvelle tâche avec le statut "À faire"
      setTodos([...todos, { ...response.data, status: 'À faire' }]);
      setNewTodoTitle('');
    } catch (error) {
      console.error("Erreur lors de l'ajout de la tâche :", error);
    }
  };

  // Gère la suppression d'une tâche (DELETE)
  const handleDeleteTodo = async (id) => {
    try {
      await axios.delete(`${API_URL}${id}/`);
      setTodos(todos.filter(todo => todo.id !== id));
    } catch (error) {
      console.error("Erreur lors de la suppression de la tâche :", error);
    }
  };

  // Gère le basculement du statut d'une tâche
  const handleToggleStatus = async (todo) => {
    let newStatus;
    let newCompleted;

    // Logique de basculement des états
    if (todo.status === 'À faire') {
      newStatus = 'En cours';
      newCompleted = false; // Le backend considère qu'elle est toujours "non-terminée"
    } else if (todo.status === 'En cours') {
      newStatus = 'Terminé';
      newCompleted = true; // L'API la marque comme terminée
    } else {
      newStatus = 'À faire';
      newCompleted = false; // Reviens à l'état initial "non-terminée"
    }

    try {
      // **CORRECTION 1** : On envoie uniquement les données que l'API peut traiter.
      // L'API ne gère que le titre et l'état `completed`.
      const updatedData = {
        title: todo.title,
        completed: newCompleted
      };
      
      const response = await axios.put(`${API_URL}${todo.id}/`, updatedData);

      // On met à jour l'état du frontend avec la réponse de l'API et le nouveau statut.
      const newTodos = todos.map(t => (t.id === todo.id ? { ...response.data, status: newStatus } : t));
      setTodos(newTodos);
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la tâche :", error);
    }
  };

  // Active le mode d'édition pour une tâche
  const handleStartEditing = (todo) => {
    setEditingTodoId(todo.id);
    setEditedTodoTitle(todo.title);
  };

  // Gère la mise à jour d'une tâche éditée (PUT)
  const handleUpdateTodo = async (id) => {
    if (!editedTodoTitle.trim()) return;
    try {
      // **CORRECTION 2** : On envoie le titre ET l'état 'completed' actuel.
      // L'API a besoin des deux pour une mise à jour complète.
      const currentTodo = todos.find(t => t.id === id);
      const updatedData = {
        title: editedTodoTitle,
        completed: currentTodo.completed // On conserve l'état 'completed'
      };
      const response = await axios.put(`${API_URL}${id}/`, updatedData);
      
      // La réponse de l'API peut ne pas contenir le statut, donc on le remet à jour localement.
      const newTodos = todos.map(t => (t.id === id ? { ...response.data, status: currentTodo.status } : t));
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

  // Filtrage des tâches par statut
  const tasksToDo = todos.filter(t => t.status === 'À faire');
  const tasksInProgress = todos.filter(t => t.status === 'En cours');
  const tasksCompleted = todos.filter(t => t.status === 'Terminé');

  return (
    <div className="App">
      <h1 className="main-title">Gestionnaire de Tâches Professionnel</h1>
      <form onSubmit={handleAddTodo} className="add-task-form">
        <input
          type="text"
          value={newTodoTitle}
          onChange={(e) => setNewTodoTitle(e.target.value)}
          placeholder="Ajouter une nouvelle tâche"
        />
        <button type="submit">Ajouter</button>
      </form>

      <div className="task-boards-container">
        
        {/* Colonne "À faire" */}
        <div className="task-board todo-board">
          <h2>À faire</h2>
          <ul className="todo-list">
            {tasksToDo.map(todo => (
              <li key={todo.id} className="task-item">
                {editingTodoId === todo.id ? (
                  <>
                    <input type="text" value={editedTodoTitle} onChange={(e) => setEditedTodoTitle(e.target.value)} />
                    <button onClick={() => handleUpdateTodo(todo.id)}>Enregistrer</button>
                    <button onClick={() => setEditingTodoId(null)}>Annuler</button>
                  </>
                ) : (
                  <>
                    <span>{todo.title}</span>
                    <div className="actions">
                      <button onClick={() => handleToggleStatus(todo)} className="status-btn">En cours</button>
                      <button onClick={() => handleStartEditing(todo)}>Modifier</button>
                      <button onClick={() => handleDeleteTodo(todo.id)} className="delete-btn">Supprimer</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
        
        {/* Colonne "En cours" */}
        <div className="task-board in-progress-board">
          <h2>En cours</h2>
          <ul className="todo-list">
            {tasksInProgress.map(todo => (
              <li key={todo.id} className="task-item">
                {editingTodoId === todo.id ? (
                  <>
                    <input type="text" value={editedTodoTitle} onChange={(e) => setEditedTodoTitle(e.target.value)} />
                    <button onClick={() => handleUpdateTodo(todo.id)}>Enregistrer</button>
                    <button onClick={() => setEditingTodoId(null)}>Annuler</button>
                  </>
                ) : (
                  <>
                    <span>{todo.title}</span>
                    <div className="actions">
                      <button onClick={() => handleToggleStatus(todo)} className="status-btn">Terminer</button>
                      <button onClick={() => handleStartEditing(todo)}>Modifier</button>
                      <button onClick={() => handleDeleteTodo(todo.id)} className="delete-btn">Supprimer</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Colonne "Terminé" */}
        <div className="task-board completed-board">
          <h2>Terminé</h2>
          <ul className="todo-list">
            {tasksCompleted.map(todo => (
              <li key={todo.id} className="task-item completed-item">
                <span>{todo.title}</span>
                <div className="actions">
                  <button onClick={() => handleToggleStatus(todo)} className="status-btn">À faire</button>
                  <button onClick={() => handleDeleteTodo(todo.id)} className="delete-btn">Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
}

export default App;