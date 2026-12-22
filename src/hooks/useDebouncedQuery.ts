import { useCallback, useEffect, useRef, useState } from 'react';
import { Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';

export function useDebouncedQuery(
  initialValue: string,
  onChange: (debouncedValue: string) => void,
  delayMs = 300,
) {
  const [inputValue, setInputValueState] = useState(initialValue);
  const subjectRef = useRef<Subject<string> | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const subject = new Subject<string>();
    subjectRef.current = subject;

    const subscription = subject
      .pipe(
        map((q) => q.trim()),
        debounceTime(delayMs),
        distinctUntilChanged(),
      )
      .subscribe((value) => {
        onChangeRef.current(value);
      });

    return () => {
      subscription.unsubscribe();
      subject.complete();
      subjectRef.current = null;
    };
  }, [delayMs]);

  const setInputValue = useCallback((value: string) => {
    setInputValueState(value);
    subjectRef.current?.next(value);
  }, []);

  const clear = useCallback(() => {
    setInputValueState('');
    subjectRef.current?.next('');
    onChangeRef.current('');
  }, []);

  return { inputValue, setInputValue, clear };
}
