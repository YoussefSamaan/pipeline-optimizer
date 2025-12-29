import { X } from 'lucide-react';

interface OutputSelectionModalProps {
    isOpen: boolean;
    outputs: string[];
    onSelect: (commodity: string) => void;
    onCancel: () => void;
}

export default function OutputSelectionModal({ isOpen, outputs, onSelect, onCancel }: OutputSelectionModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-80 max-w-full relative animate-in fade-in zoom-in duration-200">
                <button
                    onClick={onCancel}
                    className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                    aria-label="Close Modal"
                >
                    <X size={16} />
                </button>

                <h3 className="text-lg font-bold mb-4 text-gray-800">Select Output</h3>
                <p className="text-sm text-gray-500 mb-4">
                    Which output should be transferred?
                </p>

                <div className="flex flex-col gap-2">
                    {outputs.map((out) => (
                        <button
                            key={out}
                            onClick={() => onSelect(out)}
                            className="w-full text-left px-4 py-2 rounded border border-gray-200 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                        >
                            {out}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
