import React, { useState, useCallback, useMemo } from 'react';
import { generateImage } from './services/geminiService';
import { AspectRatio } from './types';
import LoadingSpinner from './components/LoadingSpinner';
import AspectRatioSelector from './components/AspectRatioSelector';
import ConceptSelector from './components/ConceptSelector';
import ImageUploader from './components/ImageUploader';

const fileToBase64 = (file: File): Promise<{ data: string; mimeType: string }> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            const data = result.split(',')[1];
            resolve({ data, mimeType: file.type });
        };
        reader.onerror = (error) => reject(error);
    });

const App: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('밤하늘을 배경으로 한 동화 속 공주 스타일의 캐릭터');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [selectedConcept, setSelectedConcept] = useState<string>('판타지');
    const [uploadedImageFile, setUploadedImageFile] = useState<File | null>(null);
    const [uploadedImageBase64, setUploadedImageBase64] = useState<{ data: string; mimeType: string } | null>(null);

    const CONCEPTS = ['동화', '사이버펑크', '판타지', '애니메이션', '레트로', '스팀펑크'];

    const uploadedImageUrl = useMemo(() => {
        if (!uploadedImageFile) return null;
        return URL.createObjectURL(uploadedImageFile);
    }, [uploadedImageFile]);

    const handleImageUpload = useCallback(async (file: File | null) => {
        setUploadedImageFile(file);
        setImageUrl(null);
        setError(null);

        if (file) {
            try {
                const base64Data = await fileToBase64(file);
                setUploadedImageBase64(base64Data);
            } catch (err) {
                console.error("Error converting file to base64", err);
                setError(err instanceof Error ? err.message : "이미지를 처리하는 데 실패했습니다.");
                setUploadedImageFile(null);
                setUploadedImageBase64(null);
            }
        } else {
            setUploadedImageBase64(null);
        }
    }, []);

    const handleGenerate = useCallback(async () => {
        if (!prompt || isLoading) return;

        setIsLoading(true);
        setError(null);
        setImageUrl(null);

        let finalPrompt: string;
        if (uploadedImageBase64) {
            // When an image is uploaded, instruct the model to use it as a reference for a new creation.
            finalPrompt = `이 이미지의 구도와 피사체를 참고해서, '${prompt}' 라는 설명에 맞게 ${selectedConcept} 스타일로 새로운 이미지를 생성해줘.`;
        } else {
            // For text-only generation.
            finalPrompt = `${prompt}, ${selectedConcept} 스타일`;
        }

        try {
            const generatedUrl = await generateImage(finalPrompt, aspectRatio, uploadedImageBase64 ?? undefined);
            setImageUrl(generatedUrl);
        } catch (err) {
            setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
            setImageUrl(null);
        } finally {
            setIsLoading(false);
        }
    }, [prompt, aspectRatio, isLoading, selectedConcept, uploadedImageBase64]);
    
    return (
        <div className="bg-gray-900 min-h-screen text-white p-4 sm:p-6 lg:p-8 font-sans">
            <div className="container mx-auto max-w-7xl">
                <header className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-500 to-pink-500">
                        Sosin 캐릭터 프로필 생성기
                    </h1>
                    <p className="mt-4 text-lg text-gray-400 max-w-3xl mx-auto">
                        아이디어를 현실로 만들어보세요. 텍스트를 입력하거나 이미지를 업로드하여 캐릭터, 장면, 컨셉을 설명하면 AI가 독특한 비주얼을 만들어 드립니다.
                    </p>
                </header>

                <main className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                    <div className="lg:col-span-2 flex flex-col gap-6 p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg h-fit">
                        <div>
                            <label htmlFor="prompt" className="block text-lg font-medium text-gray-200 mb-2">
                                자유롭게 상상력을 발휘해보세요
                            </label>
                            <textarea
                                id="prompt"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="예: 스케이트보드를 타는 레트로 스타일의 강아지"
                                className="w-full h-32 p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 text-gray-200 placeholder-gray-500 resize-none"
                                disabled={isLoading}
                            />
                        </div>
                        
                        <ConceptSelector
                            concepts={CONCEPTS}
                            selectedConcept={selectedConcept}
                            onSelect={setSelectedConcept}
                            isDisabled={isLoading}
                        />

                        <ImageUploader
                            uploadedImage={uploadedImageFile}
                            onImageUpload={handleImageUpload}
                            isDisabled={isLoading}
                        />

                        <div className={`${uploadedImageFile ? 'opacity-50' : ''}`}>
                            <AspectRatioSelector 
                                selectedAspectRatio={aspectRatio}
                                onSelect={setAspectRatio}
                                isDisabled={isLoading || !!uploadedImageFile}
                            />
                            {uploadedImageFile && <p className="text-xs text-center text-gray-500 mt-2">이미지 업로드 시 비율은 원본을 따르며, 이 옵션은 비활성화됩니다.</p>}
                        </div>

                        <button
                            onClick={handleGenerate}
                            disabled={isLoading || !prompt}
                            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 rounded-lg font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-200 ease-in-out transform hover:scale-105 disabled:scale-100"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    생성 중...
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.636 1.636l-.707-.707M12 21v-1m6.364-6.364l-.707-.707M6.343 6.343l-.707-.707" /></svg>
                                    이미지 생성
                                </>
                            )}
                        </button>
                    </div>

                    <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-6">
                         <div className="flex flex-col items-center justify-center bg-gray-900/50 p-4 rounded-2xl border border-dashed border-gray-700 aspect-square">
                            <h3 className="text-lg font-semibold text-gray-300 mb-2">원본 이미지</h3>
                             {uploadedImageUrl ? (
                                <img src={uploadedImageUrl} alt="Uploaded" className="object-contain w-full h-full rounded-lg" />
                             ) : (
                                <div className="text-center text-gray-500 flex flex-col items-center justify-center h-full">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                    <p className="mt-2 text-lg">이미지를 업로드하면 여기에 표시됩니다.</p>
                                </div>
                             )}
                         </div>
                         <div className="flex flex-col items-center justify-center bg-gray-900/50 p-4 rounded-2xl border border-dashed border-gray-700 aspect-square">
                             <h3 className="text-lg font-semibold text-gray-300 mb-2">생성된 이미지</h3>
                            <div className="w-full h-full flex items-center justify-center">
                               {isLoading && <LoadingSpinner />}
                               {error && !isLoading && (
                                    <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-lg">
                                        <p className="font-bold">생성 실패</p>
                                        <p className="text-sm mt-1">{error}</p>
                                    </div>
                                )}
                                {!isLoading && !error && imageUrl && (
                                    <img
                                        src={imageUrl}
                                        alt="Generated by AI"
                                        className="object-contain w-full h-full rounded-lg shadow-2xl"
                                    />
                                )}
                                {!isLoading && !error && !imageUrl && !uploadedImageUrl && (
                                    <div className="text-center text-gray-500">
                                        <p className="text-lg">생성된 이미지가 여기에 표시됩니다.</p>
                                    </div>
                                )}
                                 {!isLoading && !error && !imageUrl && uploadedImageUrl && (
                                    <div className="text-center text-gray-500">
                                        <p className="text-lg">'이미지 생성' 버튼을 눌러 변환을 시작하세요.</p>
                                    </div>
                                )}
                            </div>
                         </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default App;