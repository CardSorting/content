import { useState, useRef, useEffect } from 'react';

export default function RichTextEditor({ value = '', onChange, placeholder = 'Start writing...' }) {
    const [content, setContent] = useState(value);
    const [showPreview, setShowPreview] = useState(false);
    const editorRef = useRef(null);

    useEffect(() => {
        setContent(value);
    }, [value]);

    const handleContentChange = (newContent) => {
        setContent(newContent);
        onChange?.(newContent);
    };

    const insertFormatting = (format) => {
        const editor = editorRef.current;
        if (!editor) return;

        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const selectedText = content.substring(start, end);
        
        let newText = content;
        let newCursorPos = start;

        switch (format) {
            case 'bold':
                newText = content.substring(0, start) + `**${selectedText || 'bold text'}**` + content.substring(end);
                newCursorPos = start + (selectedText ? 4 + selectedText.length : 2);
                break;
            case 'italic':
                newText = content.substring(0, start) + `*${selectedText || 'italic text'}*` + content.substring(end);
                newCursorPos = start + (selectedText ? 2 + selectedText.length : 1);
                break;
            case 'link':
                const linkText = selectedText || 'link text';
                newText = content.substring(0, start) + `[${linkText}](url)` + content.substring(end);
                newCursorPos = start + linkText.length + 3;
                break;
            case 'heading':
                const lineStart = content.lastIndexOf('\n', start - 1) + 1;
                newText = content.substring(0, lineStart) + '## ' + content.substring(lineStart);
                newCursorPos = start + 3;
                break;
            case 'list':
                const listLineStart = content.lastIndexOf('\n', start - 1) + 1;
                newText = content.substring(0, listLineStart) + '- ' + content.substring(listLineStart);
                newCursorPos = start + 2;
                break;
            case 'quote':
                const quoteLineStart = content.lastIndexOf('\n', start - 1) + 1;
                newText = content.substring(0, quoteLineStart) + '> ' + content.substring(quoteLineStart);
                newCursorPos = start + 2;
                break;
        }

        handleContentChange(newText);
        
        setTimeout(() => {
            editor.focus();
            editor.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    const renderPreview = () => {
        if (!content) return <p className="text-gray-500">Nothing to preview</p>;
        
        // Simple markdown-to-HTML conversion
        let html = content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-indigo-600 hover:text-indigo-800">$1</a>')
            .replace(/^## (.*$)/gm, '<h2 class="text-2xl font-bold mb-4">$1</h2>')
            .replace(/^# (.*$)/gm, '<h1 class="text-3xl font-bold mb-4">$1</h1>')
            .replace(/^> (.*$)/gm, '<blockquote class="border-l-4 border-gray-300 pl-4 italic text-gray-600">$1</blockquote>')
            .replace(/^- (.*$)/gm, '<li class="ml-4">$1</li>')
            .replace(/\n\n/g, '</p><p class="mb-4">')
            .replace(/\n/g, '<br/>');
            
        // Wrap in paragraph tags
        html = '<p class="mb-4">' + html + '</p>';
        
        // Wrap lists properly
        html = html.replace(/(<li.*?<\/li>)/g, '<ul class="list-disc ml-8 mb-4">$1</ul>');

        return <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
    };

    const toolbarButtons = [
        { icon: '𝐁', action: () => insertFormatting('bold'), title: 'Bold' },
        { icon: '𝐼', action: () => insertFormatting('italic'), title: 'Italic' },
        { icon: '🔗', action: () => insertFormatting('link'), title: 'Link' },
        { icon: 'H', action: () => insertFormatting('heading'), title: 'Heading' },
        { icon: '•', action: () => insertFormatting('list'), title: 'List' },
        { icon: '"', action: () => insertFormatting('quote'), title: 'Quote' },
    ];

    return (
        <div className="border border-gray-300 rounded-md overflow-hidden">
            {/* Toolbar */}
            <div className="flex items-center justify-between bg-gray-50 px-3 py-2 border-b">
                <div className="flex items-center space-x-2">
                    {toolbarButtons.map((button, index) => (
                        <button
                            key={index}
                            type="button"
                            onClick={button.action}
                            className="px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded"
                            title={button.title}
                        >
                            {button.icon}
                        </button>
                    ))}
                </div>
                
                <div className="flex items-center space-x-2">
                    <button
                        type="button"
                        onClick={() => setShowPreview(!showPreview)}
                        className={`px-3 py-1 text-sm rounded ${
                            showPreview 
                                ? 'bg-indigo-600 text-white' 
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                    >
                        {showPreview ? 'Edit' : 'Preview'}
                    </button>
                </div>
            </div>

            {/* Editor/Preview */}
            <div className="relative">
                {showPreview ? (
                    <div className="p-4 min-h-[200px] bg-white">
                        {renderPreview()}
                    </div>
                ) : (
                    <textarea
                        ref={editorRef}
                        value={content}
                        onChange={(e) => handleContentChange(e.target.value)}
                        placeholder={placeholder}
                        className="w-full min-h-[200px] p-4 border-none resize-none focus:outline-none focus:ring-0"
                        rows={12}
                    />
                )}
            </div>

            {/* Helper Text */}
            <div className="px-4 py-2 bg-gray-50 border-t text-xs text-gray-500">
                <p>
                    <strong>Markdown supported:</strong> **bold**, *italic*, [link](url), ## heading, - list, &gt; quote
                </p>
            </div>
        </div>
    );
}