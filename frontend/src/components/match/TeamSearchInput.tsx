import { useState, useEffect, useRef } from 'react';
import api from '../../services/api';

interface Team {
  id: string;
  name: string;
  shortName: string | null;
}

interface Props {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
}

export default function TeamSearchInput({ id, label, placeholder, value, onChange }: Props) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [suggestions, setSuggestions] = useState<Team[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Carregar times uma vez
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await api.get('/teams');
        setTeams(res.data);
      } catch (err) {
        console.error('Erro ao buscar times para sugestões:', err);
      }
    };
    fetchTeams();
  }, []);

  // Fechar ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (val: string) => {
    onChange(val);
    if (val.trim().length > 0) {
      const filtered = teams.filter(t => 
        t.name.toLowerCase().includes(val.toLowerCase())
      );
      setSuggestions(filtered.slice(0, 5));
      setIsOpen(true);
    } else {
      setSuggestions([]);
      setIsOpen(false);
    }
  };

  const handleSelect = (teamName: string) => {
    onChange(teamName);
    setIsOpen(false);
  };

  return (
    <div className="input-group autocomplete-container" ref={containerRef} style={{ position: 'relative' }}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={() => {
          if (value.trim().length > 0) {
            handleInputChange(value);
          }
        }}
        autoComplete="off"
      />
      {isOpen && suggestions.length > 0 && (
        <ul className="autocomplete-suggestions">
          {suggestions.map((team) => (
            <li 
              key={team.id} 
              className="suggestion-item"
              onClick={() => handleSelect(team.name)}
            >
              <span className="suggestion-icon">⚽</span>
              <span className="suggestion-text">{team.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
