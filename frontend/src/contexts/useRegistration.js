import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

// یوازې د بریالي ثبت پېژند او لینک ساتو؛ د فورمې شخصي معلومات نه ساتو.
export default function useRegistration(listPath) {
  const location = useLocation();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(null);
  const [entryKey, setEntryKey] = useState(0);
  const notice = saved || location.state?.savedRecord;
  const savedRecord = notice?.listPath === listPath ? notice : null;

  function complete(id, to, message, addAnother = false) {
    const record = { id, to, message, listPath };
    if (addAnother) {
      setSaved(record);
      // نوې تشه فورمه یوازې د سرور له بریالي ځواب وروسته پرانیزو.
      setEntryKey(value => value + 1);
    } else {
      setSaved(null);
      navigate(listPath, { replace: true, state: { savedRecord: record } });
    }
  }

  return { savedRecord, entryKey, complete, locationKey: location.key };
}
