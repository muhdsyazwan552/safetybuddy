// Evidence photos attached to a subcontractor's NC / CC reply.
import React from 'react';
import ImageViewer from '@/Components/shared/ImageViewer';

export default function ReplyPhotos({ photos = [], className = '' }) {
    if (!photos.length) return null;

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {photos.map((src, n) => (
                <ImageViewer key={src} src={src} label={`Corrective action photo ${n + 1}`} className="h-24 w-24 overflow-hidden rounded-xl border border-gray-200">
                    <img src={src} alt={`Corrective action photo ${n + 1}`} className="h-full w-full object-cover" />
                </ImageViewer>
            ))}
        </div>
    );
}
