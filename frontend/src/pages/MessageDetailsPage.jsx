import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { messageError } from '../utils/messages.js';
import api from '../api/http.js';

// پخواني د پیغام لینکونه اوس د هماغه کس بشپړه خبره پرانیزي.
export default function MessageDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = usePreferences();
  const [personId, setPersonId] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setPersonId(''); setError('');
    api.get('/messages/' + id, { signal: controller.signal }).then(response => {
      if (controller.signal.aborted) return;
      const item = response.data.message;
      setPersonId(item.sender?._id === (user.id || user._id) ? item.recipient?._id : item.sender?._id);
    }).catch(error => { if (!controller.signal.aborted) setError(messageError(error)); });
    return () => controller.abort();
  }, [id, user.id, user._id]);
  if (personId) return <Navigate replace to={'/messages?person=' + personId} />;
  return <p role={error ? 'alert' : 'status'}>{t(error || 'Loading messages…')}</p>;
}
