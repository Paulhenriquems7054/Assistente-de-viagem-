import React, { useRef, useEffect } from 'react';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, placeholder }) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const isFirstLoad = useRef(true);

    useEffect(() => {
        const editor = editorRef.current;
        if (editor && value !== editor.innerHTML) {
            // Only set innerHTML on first load or if content is truly out of sync
            // to avoid resetting cursor position during typing.
            if (isFirstLoad.current) {
                editor.innerHTML = value;
                isFirstLoad.current = false;
            }
        }
    }, [value]);

    const handleInput = () => {
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    const execCmd = (command: string) => {
        document.execCommand(command, false);
        editorRef.current?.focus();
        handleInput(); // Ensure change is registered after command
    };

    const toolbarButtons = [
        { cmd: 'bold', label: 'B', title: 'Negrito' },
        { cmd: 'italic', label: 'I', title: 'Itálico' },
        { cmd: 'underline', label: 'U', title: 'Sublinhado' },
        { cmd: 'insertUnorderedList', label: '•', title: 'Lista' },
    ];

    return (
        <div className="border border-slate-300 dark:border-slate-600 rounded-md focus-within:ring-2 focus-within:ring-sky-500 bg-white dark:bg-slate-900">
            <div className="flex items-center p-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-t-md">
                {toolbarButtons.map(({ cmd, label, title }) => (
                    <button
                        key={cmd}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); execCmd(cmd); }}
                        className="w-8 h-8 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded"
                        aria-label={title}
                        title={title}
                    >
                        {label === '•' ? <span className="text-xl leading-none">∙</span> : label}
                    </button>
                ))}
            </div>
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                className="w-full p-3 h-36 overflow-y-auto outline-none prose prose-sm dark:prose-invert max-w-none"
                data-placeholder={placeholder}
                // Set initial content safely, useEffect handles subsequent updates
                dangerouslySetInnerHTML={{ __html: value }}
            />
        </div>
    );
};

export default RichTextEditor;
